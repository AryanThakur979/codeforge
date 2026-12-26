"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Code2, Sparkles, History, ArrowRight, CheckCircle2, Timer } from "lucide-react";
import { MockTestRunner, MOCK_TEST_STORAGE_KEY, formatDuration } from "@/components/tests/MockTestRunner";
import { QuizRunner, QUIZ_STORAGE_KEY } from "@/components/tests/QuizRunner";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { TestMode } from "@/types/testLab";

export function TestLabClient() {
  const { testHistory, setHydrated, setTimedTestActive } = useCodeForgeStore();
  const [activeMode, setActiveMode] = useState<TestMode>("mock");
  const [hasActiveSession, setHasActiveSession] = useState(false);

  useEffect(() => {
    setTimedTestActive(hasActiveSession);
    return () => setTimedTestActive(false);
  }, [hasActiveSession, setTimedTestActive]);

  useEffect(() => {
    setHydrated();
    // Auto-select tab if there is a live unpaused session in progress
    try {
      const mockRaw = localStorage.getItem(MOCK_TEST_STORAGE_KEY);
      if (mockRaw) {
        const m = JSON.parse(mockRaw);
        if (m?.status === "active" && m?.pausedRemainingSeconds == null) {
          setActiveMode("mock");
          return;
        }
      }
      const quizRaw = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (quizRaw) {
        const q = JSON.parse(quizRaw);
        if (q?.status === "active" && q?.pausedRemainingSeconds == null) {
          setActiveMode("quiz");
        }
      }
    } catch {}
  }, [setHydrated]);

  return (
    <div
      className={`mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 ${
        hasActiveSession && activeMode === "mock" ? "max-w-[1600px]" : "max-w-6xl"
      }`}
    >
      {/* Header & Mode Switcher (hidden while actively inside a timed mock/quiz to keep workspace focused) */}
      {!hasActiveSession && (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forge-cyan/10 border border-forge-cyan/30 text-forge-cyan text-xs font-mono uppercase tracking-wider">
                <Timer className="w-3.5 h-3.5" />
                <span>Timed Practice Environment</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                CodeForge <span className="text-gradient-neon">Test Lab</span>
              </h1>
              <p className="text-sm text-slate-600 dark:text-gray-400 max-w-2xl">
                Take realistic coding mock tests directly from our verified problem bank, or drill aptitude, CS fundamentals, and code output prediction quizzes.
              </p>
            </div>

            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Test Lab Modes"
              className="inline-flex p-1.5 rounded-2xl border border-surface-border bg-surface-secondary/70 gap-1.5 self-start md:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "mock"}
                onClick={() => setActiveMode("mock")}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all ${
                  activeMode === "mock"
                    ? "bg-forge-cyan text-white dark:text-background shadow-neon-cyan"
                    : "text-slate-700 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                <Code2 className="w-4 h-4" />
                <span>Coding Mock Test</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "quiz"}
                onClick={() => setActiveMode("quiz")}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all ${
                  activeMode === "quiz"
                    ? "bg-forge-purple text-white shadow-neon-purple"
                    : "text-slate-700 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>AI &amp; Placement Quiz</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Mode View */}
      {activeMode === "mock" ? (
        <MockTestRunner onSessionStateChange={setHasActiveSession} />
      ) : (
        <QuizRunner onSessionStateChange={setHasActiveSession} />
      )}

      {/* Recent Test History Preview (shown on setup screen) */}
      {!hasActiveSession && testHistory.length > 0 && (
        <div className="rounded-3xl border border-surface-border bg-surface/40 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-forge-cyan" />
              <span>Recent Test History</span>
            </h3>
            <Link
              href="/dashboard"
              className="min-h-[36px] inline-flex items-center gap-1 text-xs font-mono text-forge-cyan hover:underline"
            >
              <span>View Full Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {testHistory.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      item.mode === "mock"
                        ? "bg-forge-cyan/15 text-forge-cyan"
                        : "bg-forge-purple/15 text-forge-purple"
                    }`}
                  >
                    {item.mode === "mock" ? "Coding Mock" : "Quiz"}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-gray-400">
                    {new Date(item.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.title}
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-gray-300 pt-1">
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {item.score}/{item.maxScore} ({item.accuracy}%)
                  </span>
                  <span>{formatDuration(item.durationSeconds)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
