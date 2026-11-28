"use client";

import { useState, Suspense, lazy } from "react";
import {
  FileText,
  Table,
  PenTool,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Lock,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { ScratchpadTab } from "./types";
import { ScratchpadNotes } from "./ScratchpadNotes";
import { ScratchpadDryRun } from "./ScratchpadDryRun";

const ScratchpadDraw = lazy(() => import("./ScratchpadDraw"));

interface ScratchpadProps {
  slug: string;
  problemTags?: string[];
  isMobile?: boolean;
  isCollapsed?: boolean;
  isMaximized?: boolean;
  onToggleCollapse?: () => void;
  onToggleMaximize?: () => void;
  className?: string;
}

export function Scratchpad({
  slug,
  problemTags = [],
  isMobile = false,
  isCollapsed = false,
  isMaximized = false,
  onToggleCollapse,
  onToggleMaximize,
  className = "",
}: ScratchpadProps) {
  const [activeTab, setActiveTab] = useState<ScratchpadTab>("notes");
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // If collapsed on desktop, render the slim 40px bar
  if (!isMobile && isCollapsed) {
    return (
      <div
        onClick={onToggleCollapse}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleCollapse?.();
          }
        }}
        aria-label="Expand Scratchpad drawer"
        className={`h-10 px-4 border-t border-surface-border bg-surface/90 hover:bg-surface-secondary/70 flex items-center justify-between cursor-pointer transition-colors select-none group font-mono text-xs ${className}`}
      >
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-forge-cyan group-hover:scale-125 transition-transform" />
          <span className="font-bold text-slate-800 dark:text-white group-hover:text-forge-cyan transition-colors">
            Scratchpad (Rough Work)
          </span>
          <span className="hidden sm:inline text-slate-400 dark:text-gray-500 text-[11px]">
            — Notes • Dry Run • Draw
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-500 dark:text-gray-400 group-hover:text-forge-cyan transition-colors">
          <span className="text-[11px] hidden sm:inline">Click or drag to open</span>
          <ChevronUp className="w-4 h-4" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col h-full w-full bg-surface/80 border-t border-surface-border overflow-hidden select-text ${className}`}
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-border bg-surface/95 select-none shrink-0 font-mono text-xs">
        {/* Left: Title & Sub-tabs */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-xs">
            <PenTool className="w-3.5 h-3.5 text-forge-cyan" />
            <span className="hidden sm:inline">Scratchpad</span>
          </div>

          {/* Sub-tab pills */}
          <div
            className="flex items-center gap-1 bg-surface-secondary/60 p-0.5 rounded-lg border border-surface-border"
            role="tablist"
            aria-label="Scratchpad tools"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium transition-colors ${
                activeTab === "notes"
                  ? "bg-forge-cyan text-white dark:text-background font-bold shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Notes</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "dryrun"}
              onClick={() => setActiveTab("dryrun")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium transition-colors ${
                activeTab === "dryrun"
                  ? "bg-forge-cyan text-white dark:text-background font-bold shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              <Table className="w-3 h-3" />
              <span>Dry Run</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "draw"}
              onClick={() => setActiveTab("draw")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium transition-colors ${
                activeTab === "draw"
                  ? "bg-forge-cyan text-white dark:text-background font-bold shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              <PenTool className="w-3 h-3" />
              <span>Draw</span>
            </button>
          </div>
        </div>

        {/* Right: Controls (on desktop) */}
        {!isMobile && (
          <div className="flex items-center gap-1">
            {onToggleMaximize && (
              <button
                type="button"
                onClick={onToggleMaximize}
                title={isMaximized ? "Restore drawer height" : "Maximize scratchpad"}
                aria-label={isMaximized ? "Restore drawer height" : "Maximize scratchpad"}
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-surface-secondary transition-colors"
              >
                {isMaximized ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse scratchpad drawer"
                aria-label="Collapse scratchpad drawer"
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-surface-secondary transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Storage Warning Banner (if localStorage quota is exceeded or blocked) */}
      {storageWarning && (
        <div className="px-3 py-1 bg-amber-500/10 border-b border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-mono flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{storageWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="text-[10px] underline ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Sub-tab Content */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {activeTab === "notes" && (
          <ScratchpadNotes slug={slug} onStorageError={setStorageWarning} />
        )}

        {activeTab === "dryrun" && (
          <ScratchpadDryRun
            slug={slug}
            problemTags={problemTags}
            onStorageError={setStorageWarning}
          />
        )}

        {activeTab === "draw" && (
          <Suspense
            fallback={
              <div className="flex items-center justify-center h-full w-full bg-surface/50 text-xs font-mono text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-forge-cyan mr-2" />
                <span>Loading canvas...</span>
              </div>
            }
          >
            <ScratchpadDraw slug={slug} onStorageError={setStorageWarning} />
          </Suspense>
        )}
      </div>

      {/* Bottom Privacy Bar */}
      <div className="px-3 py-1 border-t border-surface-border bg-surface/90 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-gray-400 select-none shrink-0">
        <div className="flex items-center gap-1">
          <Lock className="w-2.5 h-2.5 text-forge-green" />
          <span>Your scratchpad stays in your browser. It is not sent anywhere.</span>
        </div>
        <span className="hidden sm:inline text-slate-400 dark:text-gray-600">CodeForge Private Workspace</span>
      </div>
    </div>
  );
}
