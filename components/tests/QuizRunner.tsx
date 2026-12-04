"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  Flag,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Download,
  AlertTriangle,
  PauseCircle,
  Play,
  Mail,
  ShieldAlert,
  Grid,
  RefreshCw,
  BookOpen,
  Loader2,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { CodeSnippetBlock } from "@/components/tests/CodeSnippetBlock";
import { formatDuration } from "@/components/tests/MockTestRunner";
import { validateCustomTopic } from "@/lib/testLab/validator";
import { verifyOutputQuestionsInBrowser } from "@/lib/testLab/outputVerifier";
import { pythonRunner } from "@/lib/runners/pythonRunner";
import {
  QUIZ_PRESET_GROUPS,
  PresetGroupId,
  QuizConfig,
  QuizLanguage,
  QuizQuestion,
  QuizSession,
  TestDifficulty,
} from "@/types/testLab";

export const QUIZ_STORAGE_KEY = "codeforge_quiz_session_v1";

interface SavedQuizSession extends QuizSession {
  pausedRemainingSeconds?: number | null;
}

function safeReadQuizSession(): SavedQuizSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.questions)) {
      return parsed as SavedQuizSession;
    }
  } catch {}
  return null;
}

function safeWriteQuizSession(session: SavedQuizSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      localStorage.removeItem(QUIZ_STORAGE_KEY);
    } else {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {}
}

interface QuizRunnerProps {
  onSessionStateChange?: (isActive: boolean) => void;
}

export function QuizRunner({ onSessionStateChange }: QuizRunnerProps) {
  const { addTestHistory, setHydrated } = useCodeForgeStore();

  useEffect(() => {
    setHydrated();
  }, [setHydrated]);

  // Setup state
  const [selectedPresets, setSelectedPresets] = useState<PresetGroupId[]>(["dsa", "aptitude"]);
  const [selectedSubtopics, setSelectedSubtopics] = useState<string[]>([]);
  const [customTopic, setCustomTopic] = useState("");
  const [difficulty, setDifficulty] = useState<TestDifficulty>("Mixed");
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timePreset, setTimePreset] = useState<number | "custom">(15);
  const [customMinutes, setCustomMinutes] = useState<number>(12);
  const [language, setLanguage] = useState<QuizLanguage>("english");
  const [negativeMarking, setNegativeMarking] = useState<boolean>(false);
  const [preferOfflineBank, setPreferOfflineBank] = useState<boolean>(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState("");
  const [setupError, setSetupError] = useState<string | null>(null);

  // Active / saved quiz session state
  const [session, setSession] = useState<SavedQuizSession | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "skipped" | "correct">("all");

  const historyRecordedRef = useRef<Set<string>>(new Set());

  // Hydrate saved quiz on mount
  useEffect(() => {
    const saved = safeReadQuizSession();
    if (saved) {
      if (saved.status === "active") {
        if (typeof saved.pausedRemainingSeconds === "number" && saved.pausedRemainingSeconds > 0) {
          setSession(saved);
          setRemainingSeconds(saved.pausedRemainingSeconds);
        } else {
          const left = Math.max(0, Math.floor((saved.endsAt - Date.now()) / 1000));
          setSession(saved);
          setRemainingSeconds(left);
        }
      } else if (saved.status === "completed") {
        setSession(saved);
      }
    }
  }, []);

  // Warm Pyodide silently if Python output prediction is selected
  useEffect(() => {
    const pythonSelected =
      selectedPresets.includes("output") &&
      (selectedSubtopics.length === 0 || selectedSubtopics.includes("Python"));
    if (pythonSelected && !preferOfflineBank) {
      pythonRunner.preload();
    }
  }, [selectedPresets, selectedSubtopics, preferOfflineBank]);

  const isRunningSession =
    Boolean(session && session.status === "active" && session.pausedRemainingSeconds == null);

  useEffect(() => {
    onSessionStateChange?.(isRunningSession);
  }, [isRunningSession, onSessionStateChange]);

  const effectiveMinutes =
    timePreset === "custom" ? Math.min(90, Math.max(1, customMinutes || 10)) : timePreset;

  const computeScoreStats = useCallback((s: QuizSession) => {
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const total = s.questions.length;

    const topicMap: Record<string, { topic: string; total: number; correct: number; wrong: number }> = {};

    s.questions.forEach((q) => {
      const chosen = s.answers[q.id];
      const topicName = q.topic || "General";
      if (!topicMap[topicName]) {
        topicMap[topicName] = { topic: topicName, total: 0, correct: 0, wrong: 0 };
      }
      topicMap[topicName].total += 1;

      if (chosen === null || chosen === undefined) {
        skippedCount += 1;
      } else if (chosen === q.correctIndex) {
        correctCount += 1;
        topicMap[topicName].correct += 1;
      } else {
        wrongCount += 1;
        topicMap[topicName].wrong += 1;
      }
    });

    const rawScore = s.config.negativeMarking
      ? Number((correctCount - wrongCount * 0.25).toFixed(2))
      : correctCount;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const totalSpent = Object.values(s.timeSpentByQuestion).reduce((a, b) => a + b, 0);
    const avgTimePerQ = total > 0 ? Math.round(totalSpent / total) : 0;

    const topicBreakdown = Object.values(topicMap).map((t) => ({
      ...t,
      accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    }));

    return {
      correctCount,
      wrongCount,
      skippedCount,
      total,
      rawScore,
      accuracy,
      totalSpent,
      avgTimePerQ,
      topicBreakdown,
    };
  }, []);

  const finalizeQuiz = useCallback(
    (current: SavedQuizSession) => {
      if (current.status === "completed") return;
      const completedAt = new Date().toISOString();
      const finished: SavedQuizSession = {
        ...current,
        status: "completed",
        pausedRemainingSeconds: null,
        completedAt,
      };
      setSession(finished);
      safeWriteQuizSession(finished);
      setConfirmSubmitOpen(false);
      setMobilePaletteOpen(false);

      if (!historyRecordedRef.current.has(current.id)) {
        historyRecordedRef.current.add(current.id);
        const stats = computeScoreStats(finished);
        const topicLabels =
          current.config.subtopics.length > 0
            ? current.config.subtopics.slice(0, 4)
            : current.config.presets.map(
                (id) => QUIZ_PRESET_GROUPS.find((g) => g.id === id)?.label || id
              );

        addTestHistory({
          id: current.id,
          mode: "quiz",
          title: current.config.customTopic
            ? `Quiz: ${current.config.customTopic}`
            : `Quiz: ${topicLabels.join(", ") || "Practice"}`,
          topics: topicLabels.length > 0 ? topicLabels : ["Mixed"],
          difficulty: current.config.difficulty,
          score: stats.rawScore,
          maxScore: stats.total,
          accuracy: stats.accuracy,
          correctCount: stats.correctCount,
          totalCount: stats.total,
          durationSeconds: stats.totalSpent,
          negativeMarking: current.config.negativeMarking,
          source: current.sourceInfo.source,
          date: completedAt,
        });
      }
    },
    [addTestHistory, computeScoreStats]
  );

  // Countdown + per-question timer tick
  useEffect(() => {
    if (!session || session.status !== "active" || session.pausedRemainingSeconds != null) {
      return;
    }

    const interval = setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.status !== "active" || prev.pausedRemainingSeconds != null) {
          return prev;
        }
        const left = Math.max(0, Math.floor((prev.endsAt - Date.now()) / 1000));
        setRemainingSeconds(left);

        const activeQ = prev.questions[prev.currentIndex];
        const nextTimes = { ...prev.timeSpentByQuestion };
        if (activeQ) {
          nextTimes[activeQ.id] = (nextTimes[activeQ.id] || 0) + 1;
        }

        const updated: SavedQuizSession = {
          ...prev,
          lastTickAt: Date.now(),
          timeSpentByQuestion: nextTimes,
        };

        if (left <= 0) {
          setTimeout(() => finalizeQuiz(updated), 0);
          return updated;
        }

        safeWriteQuizSession(updated);
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.id, session?.status, session?.pausedRemainingSeconds, finalizeQuiz]);

  // Keyboard shortcuts during active quiz (ArrowLeft/P, ArrowRight/N, 1-4/A-D, M)
  useEffect(() => {
    if (!isRunningSession || !session || confirmSubmitOpen) return;

    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const currQ = session.questions[session.currentIndex];
      if (!currQ) return;

      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "p") {
        e.preventDefault();
        setSession((prev) => {
          if (!prev) return prev;
          const nextIdx = Math.max(0, prev.currentIndex - 1);
          const updated = { ...prev, currentIndex: nextIdx };
          safeWriteQuizSession(updated);
          return updated;
        });
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "n") {
        e.preventDefault();
        setSession((prev) => {
          if (!prev) return prev;
          const nextIdx = Math.min(prev.questions.length - 1, prev.currentIndex + 1);
          const updated = { ...prev, currentIndex: nextIdx };
          safeWriteQuizSession(updated);
          return updated;
        });
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        const optIdx = Number(e.key) - 1;
        setSession((prev) => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            answers: { ...prev.answers, [currQ.id]: optIdx },
          };
          safeWriteQuizSession(updated);
          return updated;
        });
      } else if (["a", "b", "c", "d"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
        const optIdx = map[e.key.toLowerCase()];
        setSession((prev) => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            answers: { ...prev.answers, [currQ.id]: optIdx },
          };
          safeWriteQuizSession(updated);
          return updated;
        });
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        setSession((prev) => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            markedForReview: {
              ...prev.markedForReview,
              [currQ.id]: !prev.markedForReview[currQ.id],
            },
          };
          safeWriteQuizSession(updated);
          return updated;
        });
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isRunningSession, session, confirmSubmitOpen]);

  const handleTogglePreset = (id: PresetGroupId) => {
    setSelectedPresets((prev) => {
      if (prev.includes(id)) {
        const nextPresets = prev.filter((p) => p !== id);
        // Remove subtopics belonging to unchecked group
        const groupSubs = new Set(
          QUIZ_PRESET_GROUPS.find((g) => g.id === id)?.subtopics || []
        );
        setSelectedSubtopics((subs) => subs.filter((s) => !groupSubs.has(s)));
        return nextPresets;
      }
      return [...prev, id];
    });
  };

  const handleToggleSubtopic = (groupId: PresetGroupId, sub: string) => {
    if (!selectedPresets.includes(groupId)) {
      setSelectedPresets((prev) => [...prev, groupId]);
    }
    setSelectedSubtopics((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  };

  const startQuizGeneration = async (
    overrideConfig?: QuizConfig,
    bypassCache = false
  ) => {
    const cfg: QuizConfig = overrideConfig || {
      presets: selectedPresets,
      subtopics: selectedSubtopics,
      customTopic: customTopic.trim(),
      difficulty,
      count: questionCount,
      timeMinutes: effectiveMinutes,
      language,
      negativeMarking,
      preferOfflineBank,
    };

    if (cfg.presets.length === 0 && !cfg.customTopic) {
      setSetupError("Select at least one topic preset group or enter a custom study topic.");
      return;
    }

    const customCheck = validateCustomTopic(cfg.customTopic);
    if (!customCheck.valid) {
      setSetupError(customCheck.error || "Invalid custom topic.");
      return;
    }

    setSetupError(null);
    setIsGenerating(true);
    setGenerationStage(
      cfg.preferOfflineBank
        ? "Selecting verified questions from curated practice bank..."
        : "Generating original questions..."
    );

    try {
      const res = await fetch("/api/test/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...cfg,
          customTopic: customCheck.sanitized,
          bypassCache,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSetupError(data?.error || "Could not generate test. Please check your topic and try again.");
        setIsGenerating(false);
        return;
      }

      let questions: QuizQuestion[] = Array.isArray(data?.questions) ? data.questions : [];
      if (questions.length === 0) {
        setSetupError("No questions returned. Please try again or pick another preset.");
        setIsGenerating(false);
        return;
      }

      // Run sandbox verification in browser for AI-generated JS and Python output snippets
      const hasVerifiableAI = questions.some(
        (q) =>
          q.source === "ai" &&
          q.type === "output" &&
          (q.language === "javascript" ||
            q.language === "python" ||
            q.topic.toLowerCase() === "javascript" ||
            q.topic.toLowerCase() === "python")
      );

      if (hasVerifiableAI) {
        setGenerationStage("Verifying Python & JavaScript code snippets in browser sandbox...");
        const verified = await verifyOutputQuestionsInBrowser(questions, cfg.language);
        questions = verified.questions;
      }

      const now = Date.now();
      const durationSec = cfg.timeMinutes * 60;
      const newSession: SavedQuizSession = {
        id: `quiz-${now}-${Math.random().toString(36).slice(2, 6)}`,
        status: "active",
        config: cfg,
        questions,
        sourceInfo: {
          source: data?.source || "bank",
          fallbackReason: data?.fallbackReason,
          isCached: Boolean(data?.isCached),
        },
        answers: {},
        markedForReview: {},
        timeSpentByQuestion: {},
        currentIndex: 0,
        totalDurationSeconds: durationSec,
        endsAt: now + durationSec * 1000,
        lastTickAt: now,
        startedAt: new Date(now).toISOString(),
        pausedRemainingSeconds: null,
      };

      setSession(newSession);
      setRemainingSeconds(durationSec);
      safeWriteQuizSession(newSession);
      setReviewFilter("all");
    } catch {
      setSetupError("Network error while generating quiz. Please retry.");
    } finally {
      setIsGenerating(false);
      setGenerationStage("");
    }
  };

  const handleRetryWrongOnly = () => {
    if (!session) return;
    const wrongOrSkipped = session.questions.filter((q) => {
      const chosen = session.answers[q.id];
      return chosen === null || chosen === undefined || chosen !== q.correctIndex;
    });
    if (wrongOrSkipped.length === 0) return;

    const now = Date.now();
    const durationSec = Math.max(3, wrongOrSkipped.length * 2) * 60;
    const retrySession: SavedQuizSession = {
      id: `quiz-retry-${now}-${Math.random().toString(36).slice(2, 6)}`,
      status: "active",
      config: {
        ...session.config,
        count: wrongOrSkipped.length,
        timeMinutes: Math.max(3, wrongOrSkipped.length * 2),
      },
      questions: wrongOrSkipped,
      sourceInfo: session.sourceInfo,
      answers: {},
      markedForReview: {},
      timeSpentByQuestion: {},
      currentIndex: 0,
      totalDurationSeconds: durationSec,
      endsAt: now + durationSec * 1000,
      lastTickAt: now,
      startedAt: new Date(now).toISOString(),
      pausedRemainingSeconds: null,
    };

    setSession(retrySession);
    setRemainingSeconds(durationSec);
    safeWriteQuizSession(retrySession);
    setReviewFilter("all");
  };

  const handlePauseAndLeave = () => {
    if (!session || session.status !== "active") return;
    const left = Math.max(1, Math.floor((session.endsAt - Date.now()) / 1000));
    const paused: SavedQuizSession = {
      ...session,
      pausedRemainingSeconds: left,
    };
    setSession(paused);
    setRemainingSeconds(left);
    safeWriteQuizSession(paused);
  };

  const handleResumeSession = () => {
    if (!session || session.status !== "active") return;
    const left = session.pausedRemainingSeconds ?? remainingSeconds;
    const resumed: SavedQuizSession = {
      ...session,
      endsAt: Date.now() + left * 1000,
      lastTickAt: Date.now(),
      pausedRemainingSeconds: null,
    };
    setSession(resumed);
    setRemainingSeconds(left);
    safeWriteQuizSession(resumed);
  };

  const handleDiscardSession = () => {
    setSession(null);
    safeWriteQuizSession(null);
    setConfirmSubmitOpen(false);
  };

  const buildReportMailto = (q: QuizQuestion, index: number) => {
    const ownerEmail = (siteConfig.owner.email || "").trim();
    const subject = encodeURIComponent(
      `CodeForge Question Report (#${index + 1} - ${q.topic})`
    );
    const body = encodeURIComponent(
      `Reporting question ID: ${q.id}\nTopic: ${q.topic} (${q.difficulty})\nSource: ${q.source}\n\nQuestion:\n${q.question}\n\nMarked Correct Option: ${q.options[q.correctIndex]}\n\nIssue description:\n`
    );
    return `mailto:${ownerEmail}?subject=${subject}&body=${body}`;
  };

  const handleDownloadResults = () => {
    if (!session) return;
    const stats = computeScoreStats(session);
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: "quiz",
      config: session.config,
      sourceInfo: session.sourceInfo,
      summary: {
        score: stats.rawScore,
        maxScore: stats.total,
        accuracyPercent: stats.accuracy,
        correctCount: stats.correctCount,
        wrongCount: stats.wrongCount,
        skippedCount: stats.skippedCount,
        totalTimeSeconds: stats.totalSpent,
        avgTimePerQuestionSeconds: stats.avgTimePerQ,
      },
      topicBreakdown: stats.topicBreakdown,
      questions: session.questions.map((q) => ({
        id: q.id,
        topic: q.topic,
        difficulty: q.difficulty,
        question: q.question,
        code: q.code,
        options: q.options,
        selectedOptionIndex: session.answers[q.id] ?? null,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        timeSpentSeconds: session.timeSpentByQuestion[q.id] || 0,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codeforge-quiz-results-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // VIEW 1: COMPLETED RESULT SCREEN
  // =========================================================================
  if (session && session.status === "completed") {
    const stats = computeScoreStats(session);
    const weakTopics = stats.topicBreakdown.filter((t) => t.accuracy < 60);
    const hasWrongOrSkipped = stats.wrongCount + stats.skippedCount > 0;

    const filteredReview = session.questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        const chosen = session.answers[q.id];
        if (reviewFilter === "wrong") return chosen !== null && chosen !== undefined && chosen !== q.correctIndex;
        if (reviewFilter === "skipped") return chosen === null || chosen === undefined;
        if (reviewFilter === "correct") return chosen === q.correctIndex;
        return true;
      });

    return (
      <div className="space-y-6">
        {/* Top Metrics Card */}
        <div className="rounded-3xl border border-surface-border bg-surface/60 p-5 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forge-purple/10 border border-forge-purple/30 text-forge-purple text-xs font-mono uppercase tracking-wider">
                {session.sourceInfo.source === "bank"
                  ? "Curated Practice Bank"
                  : session.sourceInfo.source === "hybrid"
                  ? "AI + Verified Bank Hybrid"
                  : "AI-Generated Assessment"}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Score: {stats.rawScore} / {stats.total} ({stats.accuracy}% Accuracy)
              </h2>
              <p className="text-xs text-slate-600 dark:text-gray-400">
                {session.config.negativeMarking
                  ? `Negative marking enabled (+1 right, -0.25 wrong): ${stats.correctCount} right, ${stats.wrongCount} wrong, ${stats.skippedCount} skipped.`
                  : `${stats.correctCount} right, ${stats.wrongCount} wrong, ${stats.skippedCount} skipped.`}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {hasWrongOrSkipped && (
                <button
                  type="button"
                  onClick={handleRetryWrongOnly}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs font-mono font-bold hover:bg-amber-500/25 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Wrong ({stats.wrongCount + stats.skippedCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => startQuizGeneration(session.config, true)}
                disabled={isGenerating}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-secondary border border-surface-border text-xs font-mono font-semibold text-slate-800 dark:text-gray-200 hover:border-forge-cyan hover:text-forge-cyan transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
                <span>Generate Similar</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadResults}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-secondary border border-surface-border text-xs font-mono font-semibold text-slate-800 dark:text-gray-200 hover:border-forge-purple hover:text-forge-purple transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>

              <button
                type="button"
                onClick={handleDiscardSession}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
              >
                <span>New Test</span>
              </button>
            </div>
          </div>

          {/* 4 Stat Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Score</div>
              <div className="text-xl font-bold font-mono text-forge-cyan mt-1">
                {stats.rawScore} / {stats.total}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Accuracy</div>
              <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.accuracy}%
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Avg Time / Q</div>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {stats.avgTimePerQ}s
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Total Time</div>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {formatDuration(stats.totalSpent)}
              </div>
            </div>
          </div>
        </div>

        {/* Topic-Wise Breakdown */}
        <div className="rounded-3xl border border-surface-border bg-surface/50 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-slate-900 dark:text-white">
              Topic-Wise Breakdown
            </h3>
            {weakTopics.length > 0 && (
              <span className="text-xs font-mono text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
                Weak Areas: {weakTopics.map((w) => w.topic).join(", ")}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.topicBreakdown.map((tb) => {
              const isWeak = tb.accuracy < 60;
              return (
                <div
                  key={tb.topic}
                  className={`p-3.5 rounded-2xl border space-y-2 ${
                    isWeak
                      ? "border-amber-500/40 bg-amber-500/5"
                      : "border-surface-border bg-surface-secondary/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white truncate">
                      {tb.topic}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold ${
                        isWeak
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {tb.correct}/{tb.total} ({tb.accuracy}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-border overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isWeak ? "bg-amber-500" : "bg-emerald-500"}`}
                      style={{ width: `${Math.max(4, tb.accuracy)}%` }}
                    />
                  </div>
                  {isWeak && (
                    <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                      Needs Review (&lt; 60%)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold font-mono uppercase tracking-wider text-slate-900 dark:text-white">
              Question Review ({filteredReview.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "wrong", "skipped", "correct"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewFilter(tab)}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-mono font-semibold border capitalize transition-colors ${
                    reviewFilter === tab
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/40"
                      : "bg-surface-secondary text-slate-600 dark:text-gray-300 border-surface-border"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredReview.map(({ q, idx }) => {
            const chosen = session.answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            const isSkipped = chosen === null || chosen === undefined;
            const spent = session.timeSpentByQuestion[q.id] || 0;

            return (
              <article
                key={q.id}
                className="rounded-2xl border border-surface-border bg-surface/60 p-4 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-surface-secondary border border-surface-border text-slate-800 dark:text-gray-200">
                      Q{idx + 1}
                    </span>
                    <span className="text-xs font-mono text-slate-600 dark:text-gray-400">
                      {q.topic} • {q.difficulty} • {spent}s
                    </span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Correct
                      </span>
                    ) : isSkipped ? (
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-600 dark:text-gray-400 bg-surface-secondary border border-surface-border px-2.5 py-0.5 rounded-full">
                        Skipped
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2.5 py-0.5 rounded-full">
                        <XCircle className="w-3.5 h-3.5" />
                        Incorrect
                      </span>
                    )}
                  </div>

                  <a
                    href={buildReportMailto(q, idx)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-border text-xs font-mono text-slate-600 dark:text-gray-400 hover:text-forge-cyan hover:border-forge-cyan/40 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Report this question</span>
                  </a>
                </div>

                {/* Plain text question */}
                <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-white whitespace-pre-line">
                  {q.question}
                </p>

                {q.code && <CodeSnippetBlock code={q.code} language={q.language} />}

                {/* Options List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isRightOpt = optIdx === q.correctIndex;
                    const isUserPick = chosen === optIdx;
                    let cls =
                      "border-surface-border bg-surface-secondary/40 text-slate-700 dark:text-gray-300";
                    if (isRightOpt) {
                      cls =
                        "border-emerald-500/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 font-semibold";
                    } else if (isUserPick && !isRightOpt) {
                      cls =
                        "border-rose-500/60 bg-rose-500/10 text-rose-900 dark:text-rose-200";
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`p-3 rounded-xl border text-xs sm:text-sm font-mono flex items-start gap-2.5 ${cls}`}
                      >
                        <span className="font-bold shrink-0">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="break-words min-w-0 flex-1">{opt}</span>
                        {isRightOpt && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        {isUserPick && !isRightOpt && (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                <div className="p-3.5 rounded-xl bg-surface-secondary/60 border border-surface-border space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-forge-cyan uppercase tracking-wider">
                      Explanation
                    </span>
                    <span className="text-slate-500 dark:text-gray-400">
                      {q.source === "ai"
                        ? q.aiVerified === "browser-verified"
                          ? "AI-generated, may contain mistakes • Verified in browser sandbox"
                          : "AI-generated, may contain mistakes"
                        : "Curated practice bank"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                    {q.explanation}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE RUNNING QUIZ SESSION (320px-safe, Mobile 1-Q + Desktop Palette)
  // =========================================================================
  if (session && session.status === "active" && session.pausedRemainingSeconds == null) {
    const q = session.questions[session.currentIndex];
    const total = session.questions.length;
    const answeredCount = session.questions.filter(
      (item) => session.answers[item.id] !== null && session.answers[item.id] !== undefined
    ).length;
    const markedCount = session.questions.filter((item) => session.markedForReview[item.id]).length;
    const unansweredCount = total - answeredCount;
    const selectedOpt = q ? session.answers[q.id] : null;
    const isMarked = q ? Boolean(session.markedForReview[q.id]) : false;

    const timerUrgency =
      remainingSeconds <= 60
        ? "text-rose-600 dark:text-rose-400 border-rose-500/40 bg-rose-500/10"
        : remainingSeconds <= 180
        ? "text-amber-600 dark:text-amber-400 border-amber-500/40 bg-amber-500/10"
        : "text-forge-cyan border-forge-cyan/30 bg-forge-cyan/10";

    const selectOption = (optIdx: number) => {
      if (!q) return;
      const updated: SavedQuizSession = {
        ...session,
        answers: { ...session.answers, [q.id]: optIdx },
      };
      setSession(updated);
      safeWriteQuizSession(updated);
    };

    const clearOption = () => {
      if (!q) return;
      const updated: SavedQuizSession = {
        ...session,
        answers: { ...session.answers, [q.id]: null },
      };
      setSession(updated);
      safeWriteQuizSession(updated);
    };

    const toggleMark = () => {
      if (!q) return;
      const updated: SavedQuizSession = {
        ...session,
        markedForReview: {
          ...session.markedForReview,
          [q.id]: !session.markedForReview[q.id],
        },
      };
      setSession(updated);
      safeWriteQuizSession(updated);
    };

    const goToQuestion = (idx: number) => {
      const clamped = Math.max(0, Math.min(total - 1, idx));
      const updated: SavedQuizSession = {
        ...session,
        currentIndex: clamped,
      };
      setSession(updated);
      safeWriteQuizSession(updated);
      setMobilePaletteOpen(false);
    };

    return (
      <div className="space-y-4">
        {/* Sticky Top Quiz Header */}
        <div className="rounded-2xl border border-surface-border bg-surface/90 backdrop-blur-md px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-sm font-bold ${timerUrgency}`}
              aria-live="polite"
            >
              <Clock className="w-4 h-4" />
              <span>{formatDuration(remainingSeconds)}</span>
            </div>

            <span className="text-xs font-mono font-bold text-slate-700 dark:text-gray-300">
              Q {session.currentIndex + 1} / {total}
            </span>

            <button
              type="button"
              onClick={() => setMobilePaletteOpen((p) => !p)}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
              aria-expanded={mobilePaletteOpen}
            >
              <Grid className="w-4 h-4 text-forge-cyan" />
              <span>Palette</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePauseAndLeave}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200 hover:border-forge-cyan/40"
            >
              <PauseCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Pause &amp; Leave</span>
              <span className="sm:hidden">Pause</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Submit</span>
            </button>
          </div>
        </div>

        {/* Fallback notice if serving curated bank */}
        {session.sourceInfo.fallbackReason && (
          <div className="rounded-xl border border-surface-border bg-surface-secondary/60 px-4 py-2 text-xs text-slate-600 dark:text-gray-300 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-forge-cyan shrink-0" />
            <span>{session.sourceInfo.fallbackReason}</span>
          </div>
        )}

        {/* Mobile Collapsible Question Palette */}
        {mobilePaletteOpen && (
          <div className="lg:hidden rounded-2xl border border-surface-border bg-surface p-4 space-y-3">
            <div className="text-xs font-mono font-bold text-slate-700 dark:text-gray-300 uppercase">
              Question Palette ({answeredCount}/{total} Answered)
            </div>
            <div className="grid grid-cols-5 gap-2">
              {session.questions.map((item, idx) => {
                const isCurr = idx === session.currentIndex;
                const isAns = session.answers[item.id] !== null && session.answers[item.id] !== undefined;
                const isFlag = Boolean(session.markedForReview[item.id]);

                let cls = "bg-surface-secondary text-slate-700 dark:text-gray-300 border-surface-border";
                if (isFlag && isAns) {
                  cls = "bg-forge-purple/20 text-forge-purple border-forge-purple font-bold";
                } else if (isFlag) {
                  cls = "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/60 font-bold";
                } else if (isAns) {
                  cls = "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50 font-bold";
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`min-h-[44px] rounded-xl border text-xs font-mono transition-all ${cls} ${
                      isCurr ? "ring-2 ring-forge-cyan" : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 2-column Quiz Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Card (Left 8/9 cols) */}
          {q && (
            <div className="lg:col-span-8 xl:col-span-9 rounded-3xl border border-surface-border bg-surface/60 p-4 sm:p-7 backdrop-blur-xl shadow-glow-card space-y-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-forge-cyan/10 border border-forge-cyan/30 text-forge-cyan text-xs font-mono font-bold">
                    {q.topic}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-surface-border text-xs font-mono text-slate-600 dark:text-gray-300">
                    {q.difficulty}
                  </span>
                  {session.config.negativeMarking && (
                    <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                      +1 / -0.25
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={toggleMark}
                  aria-pressed={isMarked}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold transition-colors ${
                    isMarked
                      ? "bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300"
                      : "bg-surface-secondary border-surface-border text-slate-600 dark:text-gray-300 hover:border-amber-500/40"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{isMarked ? "Marked" : "Mark for Review"}</span>
                </button>
              </div>

              {/* Question Stem (Plain text only) */}
              <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line break-words">
                {q.question}
              </div>

              {/* Optional Syntax-Highlighted Code Block */}
              {q.code && <CodeSnippetBlock code={q.code} language={q.language} />}

              {/* 4 Option Buttons (min 44px height) */}
              <div className="space-y-2.5" role="radiogroup" aria-label={`Options for question ${session.currentIndex + 1}`}>
                {q.options.map((opt, optIdx) => {
                  const isSelected = selectedOpt === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => selectOption(optIdx)}
                      className={`min-h-[48px] w-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                        isSelected
                          ? "border-forge-cyan bg-forge-cyan/15 text-slate-900 dark:text-white shadow-sm ring-1 ring-forge-cyan/40"
                          : "border-surface-border bg-surface-secondary/50 text-slate-800 dark:text-gray-200 hover:border-forge-cyan/40 hover:bg-surface-secondary"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 border ${
                          isSelected
                            ? "bg-forge-cyan text-white dark:text-background border-forge-cyan"
                            : "bg-surface border-surface-border text-slate-600 dark:text-gray-400"
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="text-sm font-mono leading-relaxed break-words min-w-0 flex-1 pt-0.5">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Controls */}
              <div className="pt-4 border-t border-surface-border flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToQuestion(session.currentIndex - 1)}
                    disabled={session.currentIndex === 0}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  {selectedOpt !== null && selectedOpt !== undefined && (
                    <button
                      type="button"
                      onClick={clearOption}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-surface-border text-xs font-mono text-slate-600 dark:text-gray-400 hover:text-rose-500 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {session.currentIndex < total - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToQuestion(session.currentIndex + 1)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Review &amp; Submit</span>
                  </button>
                )}
              </div>

              <div className="hidden sm:block text-[11px] font-mono text-slate-500 dark:text-gray-500">
                Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-surface-secondary border border-surface-border">1-4</kbd> select option •{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-surface-secondary border border-surface-border">←/→</kbd> prev/next •{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-surface-secondary border border-surface-border">M</kbd> mark review
              </div>
            </div>
          )}

          {/* Desktop Question Palette (Right 4/3 cols) */}
          <aside
            aria-label="Question palette"
            className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col rounded-3xl border border-surface-border bg-surface/60 p-5 space-y-4 sticky top-20"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800 dark:text-white">
                Question Palette
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-gray-400">
                {answeredCount}/{total}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {session.questions.map((item, idx) => {
                const isCurr = idx === session.currentIndex;
                const isAns =
                  session.answers[item.id] !== null && session.answers[item.id] !== undefined;
                const isFlag = Boolean(session.markedForReview[item.id]);

                let cls =
                  "bg-surface-secondary text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40";
                if (isFlag && isAns) {
                  cls = "bg-forge-purple/20 text-forge-purple border-forge-purple font-bold";
                } else if (isFlag) {
                  cls =
                    "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/60 font-bold";
                } else if (isAns) {
                  cls =
                    "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50 font-bold";
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    aria-label={`Go to question ${idx + 1}`}
                    className={`min-h-[44px] rounded-xl border text-xs font-mono transition-all ${cls} ${
                      isCurr ? "ring-2 ring-forge-cyan scale-105" : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-surface-border space-y-2 text-[11px] font-mono text-slate-600 dark:text-gray-400">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/60" />
                  Answered
                </span>
                <span>{answeredCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500/60" />
                  Marked
                </span>
                <span>{markedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-surface-secondary border border-surface-border" />
                  Unanswered
                </span>
                <span>{unansweredCount}</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Confirm Submit Modal */}
        {confirmSubmitOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quiz-submit-dialog-title"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-md w-full rounded-3xl border border-surface-border bg-surface p-6 space-y-4 shadow-2xl">
              <h3 id="quiz-submit-dialog-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Are you sure you want to submit?
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                  <div className="text-base font-bold">{answeredCount}</div>
                  <div>Answered</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300">
                  <div className="text-base font-bold">{markedCount}</div>
                  <div>Marked</div>
                </div>
                <div className="p-2.5 rounded-xl bg-surface-secondary border border-surface-border text-slate-600 dark:text-gray-300">
                  <div className="text-base font-bold">{unansweredCount}</div>
                  <div>Skipped</div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
                >
                  Keep Reviewing
                </button>
                <button
                  type="button"
                  onClick={() => finalizeQuiz(session)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
                >
                  Submit Test
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: SETUP SCREEN (plus Paused Quiz Resume Banner)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Paused Quiz Resume Banner */}
      {session && session.status === "active" && session.pausedRemainingSeconds != null && (
        <div className="rounded-2xl border border-forge-purple/40 bg-forge-purple/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold text-forge-purple uppercase tracking-wider">
              Paused Quiz Found
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {session.questions.length} Questions •{" "}
              <span className="font-mono">{formatDuration(session.pausedRemainingSeconds)}</span> remaining
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDiscardSession}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-surface-border bg-surface text-xs font-mono font-semibold text-slate-700 dark:text-gray-300 hover:text-rose-500"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleResumeSession}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-forge-purple text-white text-xs font-mono font-bold shadow-neon-purple"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume Quiz</span>
            </button>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-surface-border bg-surface/60 p-5 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-forge-purple" />
              <span>Mode B: AI &amp; Placement Pattern Quiz</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-gray-400 mt-1">
              Practice tests inspired by placement exam patterns — MCQs and code output tracing with sandbox verification.
            </p>
          </div>
          <span className="text-[11px] font-mono px-3 py-1.5 rounded-full bg-surface-secondary border border-surface-border text-slate-600 dark:text-gray-300 shrink-0">
            5 to 20 Questions
          </span>
        </div>

        {/* Honest Note Required on Setup */}
        <div className="p-3.5 rounded-2xl border border-forge-cyan/30 bg-forge-cyan/5 text-xs text-slate-700 dark:text-gray-300 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-forge-cyan shrink-0 mt-0.5" />
          <span>
            Questions are generated by AI and may contain mistakes. Your answers stay in your browser.
          </span>
        </div>

        {/* 1. Topic Preset Groups + Expandable Subtopics */}
        <div className="space-y-3">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
            1. Topic Preset Groups &amp; Subtopics
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {QUIZ_PRESET_GROUPS.map((group) => {
              const isSelected = selectedPresets.includes(group.id);
              return (
                <div
                  key={group.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-all ${
                    isSelected
                      ? "border-forge-purple/50 bg-forge-purple/5"
                      : "border-surface-border bg-surface-secondary/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleTogglePreset(group.id)}
                    aria-pressed={isSelected}
                    className="min-h-[44px] w-full flex items-center justify-between gap-2 text-left"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {group.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-gray-400">
                        {group.description}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                        isSelected
                          ? "bg-forge-purple text-white border-forge-purple"
                          : "bg-surface border-surface-border text-slate-500 dark:text-gray-400"
                      }`}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </span>
                  </button>

                  <div className="flex flex-wrap gap-1.5">
                    {group.subtopics.map((sub) => {
                      const subActive = selectedSubtopics.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => handleToggleSubtopic(group.id, sub)}
                          aria-pressed={subActive}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                            subActive
                              ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50 font-semibold"
                              : "bg-surface border-surface-border text-slate-600 dark:text-gray-300 hover:border-forge-cyan/40"
                          }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Optional Custom Topic (max 60 chars) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="custom-quiz-topic"
              className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300"
            >
              2. Optional Custom Topic (Max 60 Chars)
            </label>
            <span className="text-[11px] font-mono text-slate-500 dark:text-gray-400">
              {customTopic.trim().length}/60
            </span>
          </div>
          <input
            id="custom-quiz-topic"
            type="text"
            maxLength={60}
            value={customTopic}
            onChange={(e) => {
              setCustomTopic(e.target.value);
              if (setupError) setSetupError(null);
            }}
            placeholder="e.g. Dynamic Programming, Deadlocks, Profit & Loss, Python generators"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-surface-border bg-surface text-sm font-sans focus:outline-none focus:border-forge-cyan"
          />
        </div>

        {/* 3. Difficulty & Question Count */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              3. Difficulty
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(["Easy", "Medium", "Hard", "Mixed"] as TestDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  aria-pressed={difficulty === diff}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                    difficulty === diff
                      ? "bg-forge-purple/15 text-forge-purple border-forge-purple/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              4. Number of Questions (5 to 20)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[5, 10, 15, 20].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setQuestionCount(num)}
                  aria-pressed={questionCount === num}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-mono font-bold border transition-all ${
                    questionCount === num
                      ? "bg-forge-purple/15 text-forge-purple border-forge-purple/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border"
                  }`}
                >
                  {num}
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={20}
                value={questionCount}
                onChange={(e) =>
                  setQuestionCount(Math.min(20, Math.max(5, Number(e.target.value) || 5)))
                }
                aria-label="Custom question count between 5 and 20"
                className="w-20 min-h-[44px] px-3 py-2 rounded-xl border border-surface-border bg-surface text-xs font-mono text-center"
              />
            </div>
          </div>
        </div>

        {/* 5. Time Limit & Explanation Language */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              5. Time Limit
            </label>
            <div className="flex flex-wrap gap-2">
              {[5, 10, 15, 20, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimePreset(m)}
                  aria-pressed={timePreset === m}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                    timePreset === m
                      ? "bg-forge-purple/15 text-forge-purple border-forge-purple/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border"
                  }`}
                >
                  {m}m
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTimePreset("custom")}
                aria-pressed={timePreset === "custom"}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-semibold border ${
                  timePreset === "custom"
                    ? "bg-forge-purple/15 text-forge-purple border-forge-purple/50"
                    : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border"
                }`}
              >
                Custom
              </button>
            </div>
            {timePreset === "custom" && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  aria-label="Custom quiz minutes"
                  className="w-24 min-h-[44px] px-3 py-2 rounded-xl border border-surface-border bg-surface text-sm font-mono"
                />
                <span className="text-xs font-mono text-slate-500 dark:text-gray-400">minutes (1–90)</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              6. Explanation Language &amp; Scoring Options
            </label>
            <div className="flex flex-wrap gap-2">
              {(["english", "hinglish"] as QuizLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  aria-pressed={language === lang}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-mono font-semibold border capitalize ${
                    language === lang
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border"
                  }`}
                >
                  {lang === "english" ? "English" : "Hinglish"}
                </button>
              ))}
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <label className="min-h-[44px] inline-flex items-center gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={negativeMarking}
                  onChange={(e) => setNegativeMarking(e.target.checked)}
                  className="w-4 h-4 accent-forge-purple rounded"
                />
                <span>Enable negative marking (+1 right, -0.25 wrong, 0 skipped)</span>
              </label>

              <label className="min-h-[44px] inline-flex items-center gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={preferOfflineBank}
                  onChange={(e) => setPreferOfflineBank(e.target.checked)}
                  className="w-4 h-4 accent-forge-cyan rounded"
                />
                <span>Use curated offline practice bank directly (instant, zero AI call)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Setup Error Feedback */}
        {setupError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{setupError}</span>
          </div>
        )}

        {/* Footer Launch */}
        <div className="pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500 dark:text-gray-400">
            Practice test inspired by placement exam patterns • Results saved locally or synced when signed in.
          </div>

          <button
            type="button"
            onClick={() => startQuizGeneration()}
            disabled={isGenerating}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-forge-purple text-white font-bold text-sm shadow-neon-purple hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{generationStage || "Generating Quiz..."}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate &amp; Start Quiz</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
