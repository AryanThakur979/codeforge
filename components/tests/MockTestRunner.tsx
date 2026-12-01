"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  Circle,
  AlertTriangle,
  Shuffle,
  Code2,
  ChevronRight,
  PauseCircle,
  RotateCcw,
  Trophy,
  ExternalLink,
  ListChecks,
} from "lucide-react";
import { premierProblems, getProblemBySlug } from "@/data/problems";
import { ProblemWorkspace } from "@/components/editor/ProblemWorkspace";
import { LanguageSelectorModal } from "@/components/editor/LanguageSelectorModal";
import { DifficultyBadge } from "@/components/problems/DifficultyBadge";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { LANGUAGES_MAP } from "@/lib/runners/languages.config";
import { SupportedLanguage } from "@/types/problem";
import { MockTestSession, TestDifficulty } from "@/types/testLab";

export const MOCK_TEST_STORAGE_KEY = "codeforge_mock_test_session_v1";

interface SavedMockSession extends MockTestSession {
  pausedRemainingSeconds?: number | null;
}

function safeReadMockSession(): SavedMockSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MOCK_TEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.problemSlugs)) {
      return parsed as SavedMockSession;
    }
  } catch {}
  return null;
}

function safeWriteMockSession(session: SavedMockSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      localStorage.removeItem(MOCK_TEST_STORAGE_KEY);
    } else {
      localStorage.setItem(MOCK_TEST_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {}
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface MockTestRunnerProps {
  onSessionStateChange?: (isActive: boolean) => void;
}

export function MockTestRunner({ onSessionStateChange }: MockTestRunnerProps) {
  const { solvedProblems, addTestHistory, setHydrated } = useCodeForgeStore();

  useEffect(() => {
    setHydrated();
  }, [setHydrated]);

  // All tags from the verified runnable problem bank
  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    premierProblems.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, []);

  // Setup state
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<TestDifficulty>("Mixed");
  const [problemCount, setProblemCount] = useState<number>(3);
  const [timePreset, setTimePreset] = useState<number | "custom">(30);
  const [customMinutes, setCustomMinutes] = useState<number>(25);
  const [language, setLanguage] = useState<SupportedLanguage>("python3");
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);

  // Active / saved session state
  const [session, setSession] = useState<SavedMockSession | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [showMobileList, setShowMobileList] = useState(false);

  const historyRecordedRef = useRef<Set<string>>(new Set());

  // Hydrate saved session on mount
  useEffect(() => {
    const saved = safeReadMockSession();
    if (saved) {
      if (saved.status === "active") {
        // If user previously paused & left, restore without showing editor until Resume or auto-resume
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

  const isRunningSession =
    Boolean(session && session.status === "active" && session.pausedRemainingSeconds == null);

  useEffect(() => {
    onSessionStateChange?.(isRunningSession);
  }, [isRunningSession, onSessionStateChange]);

  // Matching runnable problems for setup preview
  const matchingPool = useMemo(() => {
    return premierProblems.filter((p) => {
      const diffOk = difficulty === "Mixed" || p.difficulty === difficulty;
      const topicOk =
        selectedTopics.length === 0 || p.tags.some((t) => selectedTopics.includes(t));
      return diffOk && topicOk;
    });
  }, [difficulty, selectedTopics]);

  const effectiveMinutes = timePreset === "custom" ? Math.min(180, Math.max(5, customMinutes || 15)) : timePreset;

  const finalizeMockTest = useCallback(
    (current: SavedMockSession) => {
      if (current.status === "completed") return;
      const completedAt = new Date().toISOString();
      const finished: SavedMockSession = {
        ...current,
        status: "completed",
        pausedRemainingSeconds: null,
        completedAt,
      };
      setSession(finished);
      safeWriteMockSession(finished);
      setConfirmSubmitOpen(false);

      if (!historyRecordedRef.current.has(current.id)) {
        historyRecordedRef.current.add(current.id);
        const total = current.problemSlugs.length;
        const solvedCount = current.problemSlugs.filter(
          (slug) => current.attemptsBySlug[slug]?.status === "accepted"
        ).length;
        const spent = Object.values(current.timeSpentBySlug).reduce((a, b) => a + b, 0);

        addTestHistory({
          id: current.id,
          mode: "mock",
          title: `Coding Mock Test (${total} ${total === 1 ? "Problem" : "Problems"})`,
          topics: current.topics.length > 0 ? current.topics : ["Mixed DSA"],
          difficulty: current.difficulty,
          score: solvedCount,
          maxScore: total,
          accuracy: total > 0 ? Math.round((solvedCount / total) * 100) : 0,
          correctCount: solvedCount,
          totalCount: total,
          durationSeconds: spent,
          source: "problem-bank",
          date: completedAt,
        });
      }
    },
    [addTestHistory]
  );

  // Countdown + per-problem timer tick while actively taking the test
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

        const nextTimeSpent = {
          ...prev.timeSpentBySlug,
          [prev.activeSlug]: (prev.timeSpentBySlug[prev.activeSlug] || 0) + 1,
        };

        const updated: SavedMockSession = {
          ...prev,
          lastTickAt: Date.now(),
          timeSpentBySlug: nextTimeSpent,
        };

        if (left <= 0) {
          // Auto-submit on timer expiration
          setTimeout(() => finalizeMockTest(updated), 0);
          return updated;
        }

        safeWriteMockSession(updated);
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.id, session?.status, session?.pausedRemainingSeconds, finalizeMockTest]);

  const handleToggleTopic = (tag: string) => {
    setSelectedTopics((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleStartMockTest = () => {
    if (matchingPool.length === 0) return;

    // Choose unsolved problems first, then solved problems
    const unsolved = shuffle(matchingPool.filter((p) => !solvedProblems[p.slug]));
    const solved = shuffle(matchingPool.filter((p) => Boolean(solvedProblems[p.slug])));
    const picked = [...unsolved, ...solved].slice(0, Math.min(problemCount, matchingPool.length));

    const durationSec = effectiveMinutes * 60;
    const now = Date.now();
    const initialAttempts: SavedMockSession["attemptsBySlug"] = {};
    const initialTimes: Record<string, number> = {};

    picked.forEach((p) => {
      initialAttempts[p.slug] = { status: "unattempted", attempts: 0 };
      initialTimes[p.slug] = 0;
    });

    const newSession: SavedMockSession = {
      id: `mock-${now}-${Math.random().toString(36).slice(2, 6)}`,
      status: "active",
      topics: selectedTopics,
      difficulty,
      language,
      problemSlugs: picked.map((p) => p.slug),
      activeSlug: picked[0].slug,
      totalDurationSeconds: durationSec,
      startedAt: now,
      endsAt: now + durationSec * 1000,
      lastTickAt: now,
      timeSpentBySlug: initialTimes,
      attemptsBySlug: initialAttempts,
      pausedRemainingSeconds: null,
    };

    setSession(newSession);
    setRemainingSeconds(durationSec);
    safeWriteMockSession(newSession);
  };

  const handlePauseAndLeave = () => {
    if (!session || session.status !== "active") return;
    const left = Math.max(1, Math.floor((session.endsAt - Date.now()) / 1000));
    const paused: SavedMockSession = {
      ...session,
      pausedRemainingSeconds: left,
    };
    setSession(paused);
    setRemainingSeconds(left);
    safeWriteMockSession(paused);
  };

  const handleResumeSession = () => {
    if (!session || session.status !== "active") return;
    const left = session.pausedRemainingSeconds ?? remainingSeconds;
    const resumed: SavedMockSession = {
      ...session,
      endsAt: Date.now() + left * 1000,
      lastTickAt: Date.now(),
      pausedRemainingSeconds: null,
    };
    setSession(resumed);
    setRemainingSeconds(left);
    safeWriteMockSession(resumed);
  };

  const handleDiscardSession = () => {
    setSession(null);
    safeWriteMockSession(null);
    setConfirmSubmitOpen(false);
  };

  const handleAttemptUpdate = useCallback(
    (info: {
      slug: string;
      verdict: "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Error";
      passedCount: number;
      totalCount: number;
      runtimeMs: number;
    }) => {
      setSession((prev) => {
        if (!prev || prev.status !== "active") return prev;
        const curr = prev.attemptsBySlug[info.slug] || { status: "unattempted", attempts: 0 };
        const mappedStatus =
          info.verdict === "Accepted"
            ? "accepted"
            : info.verdict === "Time Limit Exceeded"
            ? "tle"
            : info.verdict === "Error"
            ? "error"
            : "wrong";

        // Preserve "accepted" once solved during test unless we want latest status; keeping accepted if already accepted is standard
        const finalStatus = curr.status === "accepted" ? "accepted" : mappedStatus;

        const updated: SavedMockSession = {
          ...prev,
          attemptsBySlug: {
            ...prev.attemptsBySlug,
            [info.slug]: {
              status: finalStatus,
              attempts: curr.attempts + 1,
              lastRuntimeMs: info.runtimeMs,
              passedCount: info.passedCount,
              totalCount: info.totalCount,
            },
          },
        };
        safeWriteMockSession(updated);
        return updated;
      });
    },
    []
  );

  // Quick popular languages for setup
  const popularLanguages = ["python3", "javascript", "typescript", "cpp", "java", "c"];
  const currentLangConfig = LANGUAGES_MAP[language] || LANGUAGES_MAP["python3"];

  // =========================================================================
  // VIEW 1: COMPLETED RESULT SCREEN
  // =========================================================================
  if (session && session.status === "completed") {
    const total = session.problemSlugs.length;
    const solvedCount = session.problemSlugs.filter(
      (s) => session.attemptsBySlug[s]?.status === "accepted"
    ).length;
    const totalTimeSpent = Object.values(session.timeSpentBySlug).reduce((a, b) => a + b, 0);
    const pct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

    return (
      <div className="space-y-6">
        {/* Top Summary Banner */}
        <div className="rounded-3xl border border-surface-border bg-surface/60 p-6 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forge-cyan/10 border border-forge-cyan/30 text-forge-cyan text-xs font-mono uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" />
                <span>Mock Test Completed</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {solvedCount} / {total} Problems Solved ({pct}%)
              </h2>
              <p className="text-sm text-slate-600 dark:text-gray-400">
                {solvedCount === total
                  ? "Outstanding work! You solved every challenge in this timed session."
                  : solvedCount > 0
                  ? "Solid progress under time pressure. Review any missed problems below to sharpen edge cases."
                  : "Timed mocks highlight areas to drill next. Open any problem below to practice without a clock."}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDiscardSession}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-forge-cyan text-white dark:text-background font-bold text-sm shadow-neon-cyan hover:opacity-95 transition-all shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start New Mock Test</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Solved</div>
              <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {solvedCount} / {total}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Time Spent</div>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {formatDuration(totalTimeSpent)}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Difficulty</div>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {session.difficulty}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/50">
              <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">Language</div>
              <div className="text-xl font-bold font-mono text-forge-cyan mt-1 truncate">
                {LANGUAGES_MAP[session.language]?.label || session.language}
              </div>
            </div>
          </div>
        </div>

        {/* Per-Problem Breakdown */}
        <div className="rounded-3xl border border-surface-border bg-surface/50 overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-border bg-surface-secondary/40 flex items-center justify-between">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-slate-900 dark:text-white">
              Problem-by-Problem Breakdown
            </h3>
          </div>
          <div className="divide-y divide-surface-border">
            {session.problemSlugs.map((slug, idx) => {
              const prob = getProblemBySlug(slug);
              const att = session.attemptsBySlug[slug] || { status: "unattempted", attempts: 0 };
              const spent = session.timeSpentBySlug[slug] || 0;

              const verdictBadge =
                att.status === "accepted"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                  : att.status === "wrong"
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30"
                  : att.status === "tle"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                  : att.status === "error"
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30"
                  : "bg-surface-secondary text-slate-600 dark:text-gray-400 border-surface-border";

              const verdictLabel =
                att.status === "accepted"
                  ? "Accepted"
                  : att.status === "wrong"
                  ? "Wrong Answer"
                  : att.status === "tle"
                  ? "Time Limit Exceeded"
                  : att.status === "error"
                  ? "Execution Error"
                  : "Unattempted";

              return (
                <div
                  key={slug}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-secondary/30 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-500 dark:text-gray-400">
                        Q{idx + 1}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {prob?.title || slug}
                      </span>
                      {prob && <DifficultyBadge difficulty={prob.difficulty} />}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 dark:text-gray-400">
                      <span>Time: {formatDuration(spent)}</span>
                      <span>•</span>
                      <span>Submissions: {att.attempts}</span>
                      {typeof att.passedCount === "number" && typeof att.totalCount === "number" && (
                        <>
                          <span>•</span>
                          <span>
                            Last run: {att.passedCount}/{att.totalCount} cases
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-mono font-semibold border ${verdictBadge}`}>
                      {verdictLabel}
                    </span>
                    <Link
                      href={`/problems/${slug}`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200 hover:border-forge-cyan hover:text-forge-cyan transition-colors"
                    >
                      <span>Practice</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE RUNNING MOCK TEST SESSION
  // =========================================================================
  if (session && session.status === "active" && session.pausedRemainingSeconds == null) {
    const solvedInSession = session.problemSlugs.filter(
      (s) => session.attemptsBySlug[s]?.status === "accepted"
    ).length;

    const timerUrgency =
      remainingSeconds <= 60
        ? "text-rose-600 dark:text-rose-400 border-rose-500/40 bg-rose-500/10"
        : remainingSeconds <= 300
        ? "text-amber-600 dark:text-amber-400 border-amber-500/40 bg-amber-500/10"
        : "text-forge-cyan border-forge-cyan/30 bg-forge-cyan/10";

    return (
      <div className="space-y-3">
        {/* Session Top Control Bar */}
        <div className="rounded-2xl border border-surface-border bg-surface/90 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 flex-wrap">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-sm font-bold ${timerUrgency}`}
              aria-live="polite"
              aria-label={`Time remaining ${formatDuration(remainingSeconds)}`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatDuration(remainingSeconds)}</span>
            </div>

            <span className="text-xs font-mono text-slate-600 dark:text-gray-300 font-semibold">
              Solved: {solvedInSession} / {session.problemSlugs.length}
            </span>

            <button
              type="button"
              onClick={() => setShowMobileList((prev) => !prev)}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-800 dark:text-gray-200"
            >
              <ListChecks className="w-4 h-4 text-forge-cyan" />
              <span>Problems ({session.problemSlugs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePauseAndLeave}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200 hover:border-forge-cyan/50 transition-colors"
            >
              <PauseCircle className="w-4 h-4" />
              <span>Leave &amp; Pause</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan hover:opacity-95 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Submit Mock Test</span>
            </button>
          </div>
        </div>

        {/* Mobile Question List Strip */}
        {showMobileList && (
          <div className="lg:hidden rounded-2xl border border-surface-border bg-surface/90 p-3 space-y-2">
            <div className="text-xs font-mono font-bold text-slate-600 dark:text-gray-400 uppercase">
              Select Problem
            </div>
            <div className="grid grid-cols-1 gap-2">
              {session.problemSlugs.map((slug, idx) => {
                const prob = getProblemBySlug(slug);
                const att = session.attemptsBySlug[slug];
                const isActive = slug === session.activeSlug;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      const updated = { ...session, activeSlug: slug };
                      setSession(updated);
                      safeWriteMockSession(updated);
                      setShowMobileList(false);
                    }}
                    className={`min-h-[44px] w-full text-left px-3 py-2 rounded-xl border text-xs font-mono flex items-center justify-between gap-2 ${
                      isActive
                        ? "border-forge-cyan bg-forge-cyan/15 text-slate-900 dark:text-white font-bold"
                        : "border-surface-border bg-surface-secondary/50 text-slate-700 dark:text-gray-300"
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {prob?.title || slug}
                    </span>
                    {att?.status === "accepted" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : att && att.attempts > 0 ? (
                      <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Workspace Grid: Side Problem List + Reused ProblemWorkspace */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch">
          {/* Desktop Question Sidebar */}
          <aside
            aria-label="Mock test problem list"
            className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col rounded-2xl border border-surface-border bg-surface/60 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-surface-border bg-surface-secondary/40 text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
              Test Problems ({session.problemSlugs.length})
            </div>
            <div className="p-2.5 space-y-2 overflow-y-auto flex-1">
              {session.problemSlugs.map((slug, idx) => {
                const prob = getProblemBySlug(slug);
                const att = session.attemptsBySlug[slug];
                const isActive = slug === session.activeSlug;
                const spent = session.timeSpentBySlug[slug] || 0;

                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      const updated = { ...session, activeSlug: slug };
                      setSession(updated);
                      safeWriteMockSession(updated);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all space-y-1.5 ${
                      isActive
                        ? "border-forge-cyan bg-forge-cyan/10 shadow-sm"
                        : "border-surface-border bg-surface-secondary/40 hover:border-forge-cyan/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-900 dark:text-white leading-snug">
                        Q{idx + 1}. {prob?.title || slug}
                      </span>
                      {att?.status === "accepted" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : att && att.attempts > 0 ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 dark:text-gray-500 shrink-0 mt-0.5" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-gray-400">
                      <span>{prob?.difficulty || session.difficulty}</span>
                      <span>{formatDuration(spent)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Reused ProblemWorkspace (Editor + Judge + Results + Scratchpad) */}
          <div className="flex-1 min-w-0 rounded-2xl border border-surface-border overflow-hidden bg-surface/20 lg:h-[calc(100vh-11rem)]">
            <ProblemWorkspace
              key={session.activeSlug}
              slug={session.activeSlug}
              mockTestConfig={{
                initialLanguage: session.language,
                onAttemptUpdate: handleAttemptUpdate,
              }}
            />
          </div>
        </div>

        {/* Confirm Submit Modal */}
        {confirmSubmitOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mock-submit-dialog-title"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-md w-full rounded-3xl border border-surface-border bg-surface p-6 space-y-4 shadow-2xl">
              <h3 id="mock-submit-dialog-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Submit Mock Test?
              </h3>
              <p className="text-sm text-slate-600 dark:text-gray-300">
                You have solved{" "}
                <strong className="text-slate-900 dark:text-white">
                  {solvedInSession} of {session.problemSlugs.length}
                </strong>{" "}
                problems with{" "}
                <strong className="text-forge-cyan font-mono">{formatDuration(remainingSeconds)}</strong>{" "}
                remaining.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
                >
                  Continue Coding
                </button>
                <button
                  type="button"
                  onClick={() => finalizeMockTest(session)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
                >
                  Yes, Finish Test
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: SETUP SCREEN (plus Resume Banner if Paused)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Paused Session Resume Banner */}
      {session && session.status === "active" && session.pausedRemainingSeconds != null && (
        <div className="rounded-2xl border border-forge-cyan/40 bg-forge-cyan/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold text-forge-cyan uppercase tracking-wider">
              Paused Mock Test Found
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {session.problemSlugs.length} Problems ({session.difficulty}) •{" "}
              <span className="font-mono">{formatDuration(session.pausedRemainingSeconds)}</span> remaining
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDiscardSession}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-surface-border bg-surface text-xs font-mono font-semibold text-slate-700 dark:text-gray-300 hover:text-rose-500 transition-colors"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleResumeSession}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume Mock Test</span>
            </button>
          </div>
        </div>
      )}

      {/* Setup Card */}
      <div className="rounded-3xl border border-surface-border bg-surface/60 p-6 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-forge-cyan" />
              <span>Mode A: Timed Coding Mock Test</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-gray-400 mt-1">
              Curated directly from our verified algorithmic problem bank (unsolved challenges prioritized first). Zero AI needed.
            </p>
          </div>
          <div className="text-xs font-mono px-3 py-1.5 rounded-full bg-surface-secondary border border-surface-border text-slate-700 dark:text-gray-300 shrink-0">
            {matchingPool.length} matching problems
          </div>
        </div>

        {/* 1. Topics Multi-Select */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
              1. Topics (Multi-Select • Leave empty for Mixed)
            </label>
            {selectedTopics.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTopics([])}
                className="text-xs font-mono text-forge-cyan hover:underline min-h-[32px]"
              >
                Clear ({selectedTopics.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {availableTopics.map((tag) => {
              const active = selectedTopics.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleToggleTopic(tag)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-mono font-medium border transition-all ${
                    active
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50 font-semibold shadow-sm"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Difficulty & Problem Count */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              2. Difficulty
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
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
            {matchingPool.length === 0 && (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                <span>
                  0 runnable automated-test problems match these filters ({difficulty} currently has no automated IO specs in our verified bank).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDifficulty("Mixed");
                    setSelectedTopics([]);
                  }}
                  className="underline font-mono font-bold shrink-0"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              3. Number of Problems (1 to 5)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setProblemCount(num)}
                  aria-pressed={problemCount === num}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-mono font-bold border transition-all ${
                    problemCount === num
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Time Limit & Language */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              4. Total Time Limit
            </label>
            <div className="flex flex-wrap gap-2">
              {[15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTimePreset(mins)}
                  aria-pressed={timePreset === mins}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                    timePreset === mins
                      ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                      : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                  }`}
                >
                  {mins} min
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTimePreset("custom")}
                aria-pressed={timePreset === "custom"}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                  timePreset === "custom"
                    ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                    : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                }`}
              >
                Custom
              </button>
            </div>
            {timePreset === "custom" && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  aria-label="Custom mock test minutes"
                  className="w-24 min-h-[44px] px-3 py-2 rounded-xl border border-surface-border bg-surface text-sm font-mono"
                />
                <span className="text-xs font-mono text-slate-500 dark:text-gray-400">minutes (5–180)</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 block">
              5. Preferred Language
            </label>
            <div className="flex flex-wrap gap-2">
              {popularLanguages.map((langKey) => {
                const cfg = LANGUAGES_MAP[langKey];
                if (!cfg) return null;
                const active = language === langKey;
                return (
                  <button
                    key={langKey}
                    type="button"
                    onClick={() => setLanguage(langKey)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-semibold border transition-all ${
                      active
                        ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/50"
                        : "bg-surface-secondary/60 text-slate-700 dark:text-gray-300 border-surface-border hover:border-forge-cyan/40"
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setIsLangModalOpen(true)}
                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-mono font-semibold border border-surface-border bg-surface hover:border-forge-cyan text-forge-cyan transition-all"
              >
                More ({currentLangConfig?.label})...
              </button>
            </div>
            <LanguageSelectorModal
              isOpen={isLangModalOpen}
              onClose={() => setIsLangModalOpen(false)}
              selectedLanguage={language}
              onSelectLanguage={(l) => {
                setLanguage(l);
                setIsLangModalOpen(false);
              }}
              hasIoSpec={true}
            />
          </div>
        </div>

        {/* Footer Start Action */}
        <div className="pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600 dark:text-gray-400 flex items-center gap-2">
            <Shuffle className="w-4 h-4 text-forge-cyan shrink-0" />
            <span>
              Will select{" "}
              <strong className="text-slate-900 dark:text-white">
                {Math.min(problemCount, matchingPool.length)}
              </strong>{" "}
              {difficulty} problems ({effectiveMinutes} min) • Unsolved first
            </span>
          </div>

          <button
            type="button"
            onClick={handleStartMockTest}
            disabled={matchingPool.length === 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-forge-cyan text-white dark:text-background font-bold text-sm shadow-neon-cyan hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Mock Test</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
