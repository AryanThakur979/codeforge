"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Compass,
  Copy,
  Flame,
  ListChecks,
  TrendingUp,
} from "lucide-react";
import { ForgeAction } from "@/lib/agent/types";

interface ForgeMessageRendererProps {
  content: string;
  actions?: ForgeAction[];
  onNavigate?: () => void;
}

const DIFF_COLORS: Record<string, string> = {
  Easy: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
  Medium: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
  Hard: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25",
};

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Safe React tokenization for **bold** and `inline code` — zero HTML injection
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, idx) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 font-mono text-[11.5px] text-cyan-700 dark:text-forge-cyan"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in non-secure context
    }
  };

  return (
    <div className="my-2 rounded-xl border border-surface-border bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10 bg-white/[0.04] text-[10px] font-mono uppercase tracking-wider text-slate-400">
        <span>{lang || "snippet"}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/10 text-slate-300 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[11.5px] leading-relaxed font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderSafeMarkdownBlocks(content: string): React.ReactNode {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return segments.map((seg, segIdx) => {
    if (seg.startsWith("```") && seg.endsWith("```")) {
      const inner = seg.slice(3, -3);
      const newlineIdx = inner.indexOf("\n");
      const lang = newlineIdx !== -1 ? inner.slice(0, newlineIdx).trim() : "";
      const code = (newlineIdx !== -1 ? inner.slice(newlineIdx + 1) : inner).trimEnd();
      return <CodeBlockCard key={segIdx} lang={lang} code={code} />;
    }

    const lines = seg.split(/\r?\n/);
    const elements: React.ReactNode[] = [];
    let listItems: string[] = [];
    let listType: "ul" | "ol" | null = null;

    const flushList = (keyPrefix: string) => {
      if (!listType || listItems.length === 0) return;
      if (listType === "ol") {
        elements.push(
          <ol key={`${keyPrefix}-ol`} className="list-decimal pl-5 my-1.5 space-y-1">
            {listItems.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {renderInlineFormatting(item)}
              </li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 my-1.5 space-y-1">
            {listItems.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {renderInlineFormatting(item)}
              </li>
            ))}
          </ul>
        );
      }
      listItems = [];
      listType = null;
    };

    lines.forEach((rawLine, lineIdx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(`${segIdx}-${lineIdx}`);
        return;
      }

      const ulMatch = line.match(/^[-*•]\s+(.+)$/);
      const olMatch = line.match(/^\d+[.)]\s+(.+)$/);

      if (ulMatch) {
        if (listType === "ol") flushList(`${segIdx}-${lineIdx}`);
        listType = "ul";
        listItems.push(ulMatch[1]);
        return;
      }

      if (olMatch) {
        if (listType === "ul") flushList(`${segIdx}-${lineIdx}`);
        listType = "ol";
        listItems.push(olMatch[1]);
        return;
      }

      flushList(`${segIdx}-${lineIdx}`);
      elements.push(
        <p key={`${segIdx}-p-${lineIdx}`} className="leading-relaxed my-1 first:mt-0 last:mb-0">
          {renderInlineFormatting(line)}
        </p>
      );
    });

    flushList(`${segIdx}-end`);
    return <React.Fragment key={segIdx}>{elements}</React.Fragment>;
  });
}

const PAGE_PATHS: Record<string, string> = {
  problems: "/problems",
  tests: "/tests",
  roadmap: "/roadmap",
  dashboard: "/dashboard",
  about: "/about",
};

export function ForgeMessageRenderer({
  content,
  actions,
  onNavigate,
}: ForgeMessageRendererProps) {
  const router = useRouter();

  const navigateTo = (href: string) => {
    router.push(href);
    onNavigate?.();
  };

  return (
    <div className="space-y-2.5 text-[13px] text-slate-700 dark:text-slate-200 break-words">
      <div>{renderSafeMarkdownBlocks(content)}</div>

      {actions && actions.length > 0 && (
        <div className="space-y-2 pt-1">
          {actions.map((action, idx) => {
            if (action.type === "open_problem") {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => navigateTo(`/problems/${action.slug}`)}
                  className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-cyan-700 dark:text-forge-cyan truncate">
                      Open {action.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${DIFF_COLORS[action.difficulty] || ""}`}
                    >
                      {action.difficulty}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-cyan-600 dark:text-forge-cyan" />
                  </div>
                </button>
              );
            }

            if (action.type === "open_page") {
              const targetPath = PAGE_PATHS[action.page] || "/problems";
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => navigateTo(targetPath)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/15 text-xs font-semibold text-purple-700 dark:text-purple-300 transition-colors"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{action.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              );
            }

            if (action.type === "suggest_problems") {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-surface-border bg-surface-secondary/70 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <ListChecks className="w-3.5 h-3.5 text-cyan-600 dark:text-forge-cyan" />
                    <span>
                      {action.topic ? `Recommended · ${action.topic}` : "Recommended Problems"}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {action.problems.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => navigateTo(`/problems/${p.slug}`)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface/80 hover:border-cyan-500/40 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                            {p.title}
                          </div>
                          {p.tags.length > 0 && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {p.tags.join(" · ")}
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${DIFF_COLORS[p.difficulty] || ""}`}
                        >
                          {p.difficulty}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            }

            if (action.type === "make_study_plan") {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-surface-border bg-surface-secondary/70 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-purple-600 dark:text-forge-purple" />
                      {action.days}-Day Study Plan
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto pr-1 space-y-2">
                    {action.plan.map((day) => (
                      <div
                        key={day.day}
                        className="rounded-lg border border-surface-border bg-surface/75 p-2 space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white">
                          Day {day.day}: {day.title}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {day.problems.map((p) => (
                            <button
                              key={p.slug}
                              type="button"
                              onClick={() => navigateTo(`/problems/${p.slug}`)}
                              className="min-h-[36px] inline-flex items-center gap-1 px-2 py-1 rounded-md border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 text-[11px] text-cyan-700 dark:text-forge-cyan transition-colors"
                            >
                              <span>{p.title}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            if (action.type === "summarize_progress") {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-surface-border bg-surface-secondary/70 p-2.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      <TrendingUp className="w-3.5 h-3.5 text-cyan-600 dark:text-forge-cyan" />
                      Progress Snapshot
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      <Flame className="w-3.5 h-3.5" />
                      {action.streak}d streak
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[11px]">
                    <div className="rounded-lg bg-surface/80 p-1.5 border border-surface-border">
                      <div className="font-bold text-slate-900 dark:text-white">{action.totalSolved}</div>
                      <div className="text-[10px] text-slate-500">Total</div>
                    </div>
                    <div className="rounded-lg bg-emerald-500/10 p-1.5 border border-emerald-500/20">
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">
                        {action.byDifficulty.Easy}
                      </div>
                      <div className="text-[10px] text-slate-500">Easy</div>
                    </div>
                    <div className="rounded-lg bg-amber-500/10 p-1.5 border border-amber-500/20">
                      <div className="font-bold text-amber-600 dark:text-amber-400">
                        {action.byDifficulty.Medium}
                      </div>
                      <div className="text-[10px] text-slate-500">Med</div>
                    </div>
                    <div className="rounded-lg bg-rose-500/10 p-1.5 border border-rose-500/20">
                      <div className="font-bold text-rose-600 dark:text-rose-400">
                        {action.byDifficulty.Hard}
                      </div>
                      <div className="text-[10px] text-slate-500">Hard</div>
                    </div>
                  </div>
                  {action.weakTopics.length > 0 && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Focus next:</span>{" "}
                      {action.weakTopics.join(", ")}
                    </div>
                  )}
                </div>
              );
            }

            return null;
          })}
        </div>
      )}
    </div>
  );
}
