"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Play,
  Send,
  RotateCcw,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Clock,
  Sparkles,
  ChevronDown,
  CheckCircle2,
  Check,
  Cpu,
  Loader2,
  Code2,
  AlertTriangle,
  Lock,
  Unlock,
  Eye,
  EyeOff,
} from "lucide-react";
import { getProblemBySlug, problems } from "@/data/problems";
import { DifficultyBadge } from "@/components/problems/DifficultyBadge";
import { CodeEditor, CodeEditorHandle } from "@/components/editor/CodeEditor";
import { TestResultsPanel } from "@/components/editor/TestResultsPanel";
import { MobileToolbar } from "@/components/editor/MobileToolbar";
import { CelebrationOverlay } from "@/components/editor/CelebrationOverlay";
import { AIHintPanel } from "@/components/editor/AIHintPanel";
import { useCodeForgeStore, loadResolvedDraft } from "@/store/useCodeForgeStore";
import { jsRunner } from "@/lib/runners/javascriptRunner";
import { tsRunner } from "@/lib/runners/typescriptRunner";
import { pythonRunner, PyodideStatus } from "@/lib/runners/pythonRunner";
import { judge0Runner } from "@/lib/runners/judge0Runner";
import { RunnerResponse, TestCaseInput } from "@/lib/runners/types";
import { LEETCODE_LANGUAGES, SupportedLanguage } from "@/types/problem";
import {
  assembleFullCode,
  computeLockedBoundaries,
  extractSlotFromFullDocument,
  getStarterParts,
  isErrorInLockedRegion,
} from "@/lib/templateModel";
import { LanguageSelectorModal } from "@/components/editor/LanguageSelectorModal";
import { LANGUAGES_MAP, getLanguageConfig } from "@/lib/runners/languages.config";
import { PROBLEM_IO_SPECS } from "@/data/problems/ioSpecs";
import { Scratchpad } from "@/components/editor/scratchpad/Scratchpad";
import { safeGetStorage, safeSetStorage } from "@/components/editor/scratchpad/useStorage";
import {
  DEFAULT_DRAWER_HEIGHT,
  MIN_DRAWER_HEIGHT,
  MIN_EDITOR_HEIGHT,
  DrawerState,
} from "@/components/editor/scratchpad/types";

export interface MockTestWorkspaceConfig {
  initialLanguage?: SupportedLanguage;
  onAttemptUpdate?: (info: {
    slug: string;
    verdict: "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Error";
    passedCount: number;
    totalCount: number;
    runtimeMs: number;
  }) => void;
}

interface ProblemWorkspaceProps {
  slug: string;
  mockTestConfig?: MockTestWorkspaceConfig;
}

export function ProblemWorkspace({ slug, mockTestConfig }: ProblemWorkspaceProps) {
  const problem = useMemo(() => getProblemBySlug(slug), [slug]);

  // Global store
  const {
    solvedProblems,
    markProblemSolved,
    recordSubmission,
    userCodeDrafts,
    saveCodeDraft,
    isHydrated,
    setHydrated,
    setEditorFullscreen,
    setActiveEditorContext,
  } = useCodeForgeStore();

  const hasIoSpec = Boolean(problem && PROBLEM_IO_SPECS[problem.slug]);

  // Local component states
  const [language, setLanguage] = useState<SupportedLanguage>(() => {
    const isAllowedOnProblem = (k: string) => {
      const cfg = LANGUAGES_MAP[k];
      if (!cfg || !cfg.enabled) return false;
      if (hasIoSpec && cfg.supportsStructuredIo === false) return false;
      if (!hasIoSpec && !cfg.isBrowserExecution && k !== "python") return false;
      return true;
    };

    if (mockTestConfig?.initialLanguage && isAllowedOnProblem(mockTestConfig.initialLanguage)) {
      return mockTestConfig.initialLanguage;
    }
    if (typeof window !== "undefined") {
      try {
        const savedPerProblem = localStorage.getItem(`codeforge_lang_${slug}`);
        if (savedPerProblem && isAllowedOnProblem(savedPerProblem)) {
          return savedPerProblem;
        }
        const savedGlobal = localStorage.getItem("codeforge_last_language");
        if (savedGlobal && isAllowedOnProblem(savedGlobal)) {
          return savedGlobal;
        }
      } catch {}
    }
    return "python3";
  });
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);

  const [showIoCode, setShowIoCode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem("cf-editor-show-io-v1") === "true";
      } catch {}
    }
    return false;
  });

  const [globalEditFullFile, setGlobalEditFullFile] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem("cf-editor-edit-full-v1") === "true";
      } catch {}
    }
    return false;
  });

  const [editFullFile, setEditFullFile] = useState<boolean>(() => globalEditFullFile);
  const [migrationNote, setMigrationNote] = useState<string | null>(null);
  const [lockedBlockNotice, setLockedBlockNotice] = useState<boolean>(false);
  const lockedNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const starterParts = useMemo(
    () => (problem ? getStarterParts(problem, language) : null),
    [problem, language]
  );

  // Initialize code with saved v3 slot draft (even if empty "") or migrated draft
  const [code, setCode] = useState<string>(() => {
    if (typeof window !== "undefined" && problem) {
      const resolved = loadResolvedDraft(problem, language, undefined, globalEditFullFile);
      return resolved.fullCode;
    }
    return problem ? getStarterParts(problem, language).fullCode : "";
  });

  // Track currently loaded problem slug + language to prevent overwriting code on re-renders
  const loadedProblemLangRef = useRef<string>(problem ? `${problem.slug}_${language}` : "");
  const hasHydratedSyncRef = useRef<boolean>(false);
  const [mobileTab, setMobileTab] = useState<
    "description" | "hints" | "editor" | "results" | "scratchpad"
  >("description");
  const [leftTab, setLeftTab] = useState<"description" | "hints">("description");
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<RunnerResponse | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [celebrationOpen, setCelebrationOpen] = useState(false);
  const [lastPassedRuntime, setLastPassedRuntime] = useState(0);
  const [pyodideStatus, setPyodideStatus] = useState<PyodideStatus>("idle");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customInputText, setCustomInputText] = useState("");

  const editorRef = useRef<CodeEditorHandle>(null);
  const middleContainerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(500);

  // Scratchpad drawer state (persisted in localStorage, auto-collapses on screens < 800px)
  const [drawerState, setDrawerState] = useState<DrawerState>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = safeGetStorage<DrawerState | null>(
          "codeforge_scratchpad_drawer_state",
          null
        );
        if (saved && typeof saved.isCollapsed === "boolean") {
          return saved;
        }
        const isShortScreen = window.innerHeight < 800;
        return {
          isCollapsed: isShortScreen,
          height: DEFAULT_DRAWER_HEIGHT,
          isMaximized: false,
        };
      } catch {}
    }
    return {
      isCollapsed: false,
      height: DEFAULT_DRAWER_HEIGHT,
      isMaximized: false,
    };
  });

  const isDraggingDividerRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartHeightRef = useRef(DEFAULT_DRAWER_HEIGHT);

  // Observe middle container height for desktop flex limits
  useEffect(() => {
    const el = middleContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.height > 0) {
          setContainerHeight(Math.round(entry.contentRect.height));
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute drawer limits: editor never smaller than 220px, Scratchpad between 120px and 60% of free height
  const maxDrawerHeight = Math.max(
    MIN_DRAWER_HEIGHT,
    Math.min(containerHeight - MIN_EDITOR_HEIGHT, Math.floor(containerHeight * 0.6))
  );
  const effectiveDrawerHeight = Math.max(
    MIN_DRAWER_HEIGHT,
    Math.min(drawerState.height || DEFAULT_DRAWER_HEIGHT, maxDrawerHeight)
  );

  const updateDrawerState = (partial: Partial<DrawerState>) => {
    setDrawerState((prev) => {
      const next = { ...prev, ...partial };
      safeSetStorage("codeforge_scratchpad_drawer_state", next);
      return next;
    });
  };

  const handleToggleDrawerCollapse = () => {
    updateDrawerState({ isCollapsed: !drawerState.isCollapsed });
  };

  const handleToggleDrawerMaximize = () => {
    updateDrawerState({ isMaximized: !drawerState.isMaximized });
  };

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    isDraggingDividerRef.current = true;
    dragStartYRef.current = e.clientY;
    dragStartHeightRef.current = drawerState.isMaximized
      ? maxDrawerHeight
      : effectiveDrawerHeight;
  };

  const handleDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingDividerRef.current) return;
    const deltaY = dragStartYRef.current - e.clientY;
    const newHeight = Math.max(
      MIN_DRAWER_HEIGHT,
      Math.min(dragStartHeightRef.current + deltaY, maxDrawerHeight)
    );
    setDrawerState((prev) => ({
      ...prev,
      height: newHeight,
      isCollapsed: false,
      isMaximized: false,
    }));
  };

  const handleDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingDividerRef.current) return;
    isDraggingDividerRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    safeSetStorage("codeforge_scratchpad_drawer_state", drawerState);
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleToggleDrawerCollapse();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const newHeight = Math.min(effectiveDrawerHeight + 20, maxDrawerHeight);
      updateDrawerState({ height: newHeight, isCollapsed: false, isMaximized: false });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (effectiveDrawerHeight - 20 < MIN_DRAWER_HEIGHT) {
        updateDrawerState({ isCollapsed: true });
      } else {
        updateDrawerState({
          height: effectiveDrawerHeight - 20,
          isCollapsed: false,
          isMaximized: false,
        });
      }
    }
  };

  // Right column container measurement for editor & results panel split
  const rightColRef = useRef<HTMLDivElement>(null);
  const [rightColHeight, setRightColHeight] = useState(700);
  const [isShakingResults, setIsShakingResults] = useState(false);

  // Results panel split & collapse state (persisted in localStorage)
  const [resultsState, setResultsState] = useState<{ height: number; isCollapsed: boolean }>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("codeforge_editor_results_split_v1");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed.height === "number" && typeof parsed.isCollapsed === "boolean") {
            return parsed;
          }
        }
      } catch {}
    }
    // Default: compact (collapsed) when empty so editor gets maximum space (~70%+)!
    return { height: 260, isCollapsed: true };
  });

  const isDraggingResultsDividerRef = useRef(false);
  const resultsDragStartYRef = useRef(0);
  const resultsDragStartHeightRef = useRef(260);

  useEffect(() => {
    setEditorFullscreen(isFullscreen);
    return () => setEditorFullscreen(false);
  }, [isFullscreen, setEditorFullscreen]);

  // Listen for Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  // Observe right column height
  useEffect(() => {
    const el = rightColRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.height > 0) {
          setRightColHeight(Math.round(entry.contentRect.height));
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Results limits: editor never below 220px, results between 80px and 45% of height
  const minEditorHeight = 220;
  const minResultsHeight = 80;
  const customInputOffset = showCustomInput ? 80 : 0;
  const ioBarOffset = starterParts?.hasLockableRegions ? 36 : 0;
  const scratchpadOffset = drawerState.isCollapsed ? 40 : effectiveDrawerHeight;
  const fixedBarsOffset = 110 + ioBarOffset + customInputOffset + scratchpadOffset;
  const maxResultsHeight = Math.max(
    minResultsHeight,
    Math.min(
      Math.max(minResultsHeight, rightColHeight - minEditorHeight - fixedBarsOffset),
      Math.floor(rightColHeight * 0.45)
    )
  );
  const effectiveResultsHeight = Math.max(
    minResultsHeight,
    Math.min(resultsState.height || Math.round(rightColHeight * 0.3), maxResultsHeight)
  );

  const updateResultsState = (partial: Partial<typeof resultsState>) => {
    setResultsState((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem("codeforge_editor_results_split_v1", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleToggleResultsCollapse = () => {
    updateResultsState({ isCollapsed: !resultsState.isCollapsed });
  };

  const handleResultsDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    isDraggingResultsDividerRef.current = true;
    resultsDragStartYRef.current = e.clientY;
    resultsDragStartHeightRef.current = effectiveResultsHeight;
  };

  const handleResultsDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingResultsDividerRef.current) return;
    // Dragging UP increases results height
    const deltaY = resultsDragStartYRef.current - e.clientY;
    const newHeight = Math.max(
      minResultsHeight,
      Math.min(resultsDragStartHeightRef.current + deltaY, maxResultsHeight)
    );
    setResultsState((prev) => ({
      ...prev,
      height: newHeight,
      isCollapsed: false,
    }));
  };

  const handleResultsDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingResultsDividerRef.current) return;
    isDraggingResultsDividerRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    try {
      localStorage.setItem("codeforge_editor_results_split_v1", JSON.stringify(resultsState));
    } catch {}
  };

  const handleResultsDividerDoubleClick = () => {
    // Reset to default: Editor ~68%, Results ~32%
    const defaultHeight = Math.round(rightColHeight * 0.32);
    updateResultsState({ height: defaultHeight, isCollapsed: false });
  };

  const handleResultsDividerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleToggleResultsCollapse();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const newHeight = Math.min(effectiveResultsHeight + 20, maxResultsHeight);
      updateResultsState({ height: newHeight, isCollapsed: false });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (effectiveResultsHeight - 20 < minResultsHeight) {
        updateResultsState({ isCollapsed: true });
      } else {
        updateResultsState({ height: effectiveResultsHeight - 20, isCollapsed: false });
      }
    }
  };

  useEffect(() => {
    setHydrated();
  }, [setHydrated]);

  const lockedBounds = useMemo(() => {
    if (!starterParts) {
      return {
        isLocked: false,
        headLen: 0,
        tailLen: 0,
        slotFrom: 0,
        slotTo: code.length,
        headLineCount: 0,
        tailLineCount: 0,
        totalLines: 1,
      };
    }
    return computeLockedBoundaries(code, starterParts, editFullFile);
  }, [code, starterParts, editFullFile]);

  const studentSlotCode = useMemo(() => {
    if (!starterParts || !starterParts.hasLockableRegions) return code;
    const extracted = extractSlotFromFullDocument(code, starterParts);
    return extracted !== null ? extracted : code;
  }, [code, starterParts]);

  const handleSelectLanguage = (newLang: string) => {
    if (!problem) return;
    const isBrowserOrLegacy =
      newLang === "javascript" ||
      newLang === "typescript" ||
      newLang === "python3" ||
      newLang === "python";

    if (!hasIoSpec && !isBrowserOrLegacy) {
      alert(
        "This problem does not have standard stdin/stdout test specs yet and currently supports JavaScript, TypeScript, and Python 3. Please select an IO-supported problem to practice in " +
          (LANGUAGES_MAP[newLang]?.label || newLang) +
          "."
      );
      return;
    }

    if (hasIoSpec && LANGUAGES_MAP[newLang]?.supportsStructuredIo === false) {
      alert(
        (LANGUAGES_MAP[newLang]?.label || newLang) +
          " is experimental and not enabled for structured stub problems yet."
      );
      return;
    }

    // Save current language draft cleanly (slot-only in locked mode, full file in Edit full file mode)
    if (lockedBounds.isLocked) {
      saveCodeDraft(problem.slug, language, studentSlotCode, "slot");
    } else if (editFullFile && starterParts?.hasLockableRegions) {
      saveCodeDraft(problem.slug, language, code, "full");
    } else {
      saveCodeDraft(problem.slug, language, code, "slot");
    }

    setLanguage(newLang);
    try {
      localStorage.setItem(`codeforge_lang_${problem.slug}`, newLang);
      localStorage.setItem("codeforge_last_language", newLang);
    } catch {}

    const newKey = `${problem.slug}_${newLang}`;
    loadedProblemLangRef.current = newKey;
    const resolved = loadResolvedDraft(problem, newLang, userCodeDrafts, globalEditFullFile);
    setCode(resolved.fullCode);
    setEditFullFile(resolved.isFullFileMode);
    setMigrationNote(resolved.migrationNote || null);
    setResults(null);
    const nextParts = getStarterParts(problem, newLang);
    requestAnimationFrame(() => {
      editorRef.current?.focusSlot(nextParts.cursorOffsetInSlot);
    });
  };

  // Pyodide status listener
  useEffect(() => {
    const unsubscribe = pythonRunner.subscribeStatus((status) => {
      setPyodideStatus(status);
    });
    return unsubscribe;
  }, []);

  // When switching to Python3, preload Pyodide lazily
  useEffect(() => {
    if (language === "python3" || language === "python") {
      pythonRunner.preload();
    }
  }, [language]);

  // Load code drafts or starter code on problem/language change or initial hydration sync
  useEffect(() => {
    if (!problem) return;
    const key = `${problem.slug}_${language}`;
    const isKeyChange = loadedProblemLangRef.current !== key;
    const isInitialHydrationSync = !hasHydratedSyncRef.current && isHydrated;

    if (isKeyChange || isInitialHydrationSync) {
      loadedProblemLangRef.current = key;
      if (isInitialHydrationSync) {
        hasHydratedSyncRef.current = true;
      }
      const resolved = loadResolvedDraft(problem, language, userCodeDrafts, globalEditFullFile);
      setCode(resolved.fullCode);
      setEditFullFile(resolved.isFullFileMode);
      setMigrationNote(resolved.migrationNote || null);
      if (isKeyChange) {
        setResults(null);
      }
    }
  }, [problem, language, isHydrated, userCodeDrafts, globalEditFullFile]);

  const nextSlug = useMemo(() => {
    if (!problem) return undefined;
    const currentIndex = problems.findIndex((p) => p.slug === problem.slug);
    if (currentIndex >= 0 && currentIndex < problems.length - 1) {
      return problems[currentIndex + 1].slug;
    }
    return undefined;
  }, [problem]);

  const prevSlug = useMemo(() => {
    if (!problem) return undefined;
    const currentIndex = problems.findIndex((p) => p.slug === problem.slug);
    if (currentIndex > 0) {
      return problems[currentIndex - 1].slug;
    }
    return undefined;
  }, [problem]);

  const hintsUsed = useMemo(() => {
    if (!problem || typeof window === "undefined") return 0;
    try {
      const saved = localStorage.getItem(`codeforge_ai_hints_${problem.slug}`);
      if (saved) {
        const arr = JSON.parse(saved);
        return Array.isArray(arr) ? arr.length : 0;
      }
    } catch {}
    return 0;
  }, [problem]);

  if (!problem) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Problem Not Found</h1>
        <p className="text-sm text-slate-600 dark:text-gray-400">The requested problem could not be found.</p>
        <Link
          href="/problems"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forge-cyan text-white dark:text-background font-semibold text-sm"
        >
          Return to Problems Directory
        </Link>
      </div>
    );
  }

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    if (starterParts?.hasLockableRegions && !editFullFile) {
      const slotOnly = extractSlotFromFullDocument(newCode, starterParts);
      if (slotOnly !== null) {
        saveCodeDraft(problem.slug, language, slotOnly, "slot");
        return;
      }
    }
    saveCodeDraft(
      problem.slug,
      language,
      newCode,
      editFullFile && starterParts?.hasLockableRegions ? "full" : "slot"
    );
  };

  const handleLockedEditBlocked = () => {
    setLockedBlockNotice(true);
    if (lockedNoticeTimerRef.current) {
      clearTimeout(lockedNoticeTimerRef.current);
    }
    lockedNoticeTimerRef.current = setTimeout(() => {
      setLockedBlockNotice(false);
    }, 2600);
  };

  const handleToggleShowIo = () => {
    setShowIoCode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("cf-editor-show-io-v1", next ? "true" : "false");
      } catch {}
      return next;
    });
  };

  const handleToggleEditFullFile = () => {
    if (!starterParts?.hasLockableRegions) return;
    if (!editFullFile) {
      try {
        const warned = localStorage.getItem("cf-editor-full-warned-v1") === "1";
        if (!warned) {
          const ok = window.confirm(
            "You are editing the input and output code. The judge expects the exact input format given in the problem."
          );
          if (!ok) return;
          localStorage.setItem("cf-editor-full-warned-v1", "1");
        }
        localStorage.setItem("cf-editor-edit-full-v1", "true");
      } catch {}
      setGlobalEditFullFile(true);
      setEditFullFile(true);
      saveCodeDraft(problem.slug, language, code, "full");
      return;
    }

    // Returning from Edit full file -> locked slot mode
    const extracted = extractSlotFromFullDocument(code, starterParts);
    if (extracted !== null) {
      try {
        localStorage.setItem("cf-editor-edit-full-v1", "false");
      } catch {}
      setGlobalEditFullFile(false);
      setEditFullFile(false);
      setMigrationNote(null);
      setCode(assembleFullCode(starterParts.head, extracted, starterParts.tail));
      saveCodeDraft(problem.slug, language, extracted, "slot");
      return;
    }

    const revertOk = window.confirm(
      "Your input/output boilerplate was modified. Restore the standard input/output template so only your solution slot stays editable?"
    );
    if (!revertOk) return;

    try {
      localStorage.setItem("cf-editor-edit-full-v1", "false");
    } catch {}
    setGlobalEditFullFile(false);
    setEditFullFile(false);
    setMigrationNote(null);
    setCode(starterParts.fullCode);
    saveCodeDraft(problem.slug, language, starterParts.slot, "slot");
  };

  const handleResetCode = () => {
    const editableContent = lockedBounds.isLocked ? studentSlotCode : code;
    if (editableContent.trim().length > 0) {
      if (!window.confirm("Reset your solution to the original starter template?")) {
        return;
      }
    }
    const parts = starterParts || getStarterParts(problem, language);
    setCode(parts.fullCode);
    setMigrationNote(null);
    if (editFullFile && parts.hasLockableRegions) {
      saveCodeDraft(problem.slug, language, parts.fullCode, "full");
    } else {
      saveCodeDraft(problem.slug, language, parts.slot, "slot");
    }
    setResults(null);
    requestAnimationFrame(() => {
      editorRef.current?.focusSlot(parts.cursorOffsetInSlot);
    });
  };

  const runWithLanguage = async (
    testCasesToRun: typeof problem.testCases,
    mode: "run" | "submit" = "run",
    customInput?: string
  ): Promise<RunnerResponse> => {
    const isPython = language === "python3" || language === "python";
    const isJS = language === "javascript";
    const isTS = language === "typescript";

    // 1. In-browser execution for Python, JavaScript, and TypeScript
    // Python & JavaScript ALWAYS run in browser Web Workers. Never routed to cloud judge.
    if (isPython || isJS || isTS) {
      let casesToExecute: TestCaseInput[];

      if (customInput !== undefined) {
        casesToExecute = [
          {
            id: 1,
            input: [customInput],
            stdin: customInput,
            expected: "",
            isHidden: false,
            description: "Custom Input",
          },
        ];
      } else {
        const ioSpec = PROBLEM_IO_SPECS[problem.slug];
        casesToExecute = testCasesToRun.map((tc, idx) => {
          let stdin = tc.stdin;
          if (!stdin && ioSpec?.tests?.[idx]?.input) {
            stdin = ioSpec.tests[idx].input;
          }
          if (!stdin) {
            if (typeof tc.input === "string") {
              stdin = tc.input;
            } else if (Array.isArray(tc.input) && tc.input.length === 1 && typeof tc.input[0] === "string") {
              stdin = tc.input[0];
            } else if (Array.isArray(tc.input) && tc.input.length === 2 && Array.isArray(tc.input[0])) {
              stdin = `${tc.input[0].length}\n${tc.input[0].join(" ")}\n${tc.input[1]}`;
            } else if (Array.isArray(tc.input)) {
              stdin = tc.input.map((x) => (Array.isArray(x) ? x.join(" ") : String(x))).join("\n");
            } else {
              stdin = String(tc.input ?? "");
            }
          }

          let expectedOutput = tc.expectedOutput;
          if (!expectedOutput && ioSpec?.tests?.[idx]?.expectedOutput) {
            expectedOutput = ioSpec.tests[idx].expectedOutput;
          }
          if (!expectedOutput) {
            if (Array.isArray(tc.expected)) {
              expectedOutput = tc.expected.join(" ");
            } else if (typeof tc.expected === "boolean") {
              expectedOutput = tc.expected ? "true" : "false";
            } else {
              expectedOutput = String(tc.expected ?? "");
            }
          }

          return {
            id: tc.id,
            input: tc.input,
            expected: expectedOutput !== undefined ? expectedOutput : tc.expected,
            stdin,
            expectedOutput,
            isHidden: tc.isHidden,
            description: tc.description,
          };
        });
      }

      const executeBrowserCases = async (casesToExecute: TestCaseInput[]) => {
        if (isPython) {
          return await pythonRunner.run(code, problem.functionName, casesToExecute);
        } else if (isJS) {
          return await jsRunner.run(code, problem.functionName, casesToExecute);
        } else {
          return await tsRunner.run(code, problem.functionName, casesToExecute);
        }
      };

      const visibleRes = await executeBrowserCases(casesToExecute);

      // For Submit on IO-spec problems, run server-only hidden test inputs in browser
      // and grade outputs strictly on the server so expected outputs never reach the client.
      if (mode === "submit" && customInput === undefined && PROBLEM_IO_SPECS[problem.slug]) {
        if (visibleRes.status === "error") {
          return visibleRes;
        }
        try {
          const hiddenRes = await fetch("/api/tests/hidden-inputs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: problem.slug }),
          });
          if (hiddenRes.ok) {
            const hiddenData = await hiddenRes.json();
            const hiddenInputs: Array<{ id: number; input: string; description?: string }> =
              Array.isArray(hiddenData?.inputs) ? hiddenData.inputs : [];

            if (hiddenInputs.length > 0) {
              const hiddenCases: TestCaseInput[] = hiddenInputs.map((h) => ({
                id: h.id,
                input: [h.input],
                stdin: h.input,
                expected: "",
                expectedOutput: "",
                isHidden: true,
                description: h.description,
              }));

              const hiddenExec = await executeBrowserCases(hiddenCases);
              const gradeRes = await fetch("/api/tests/grade", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  slug: problem.slug,
                  results: hiddenExec.results.map((r) => ({
                    id: r.testCaseId,
                    actual: r.actual,
                    error: r.error,
                    isTimeout: r.isTimeout,
                    runtime: r.runtime,
                  })),
                }),
              });

              if (gradeRes.ok) {
                const gradeData = await gradeRes.json();
                const gradedResults = Array.isArray(gradeData?.results) ? gradeData.results : [];
                const combinedResults = [...visibleRes.results, ...gradedResults];
                const allPassed = combinedResults.every((r) => r.passed);
                const anyTle = combinedResults.some((r) => r.isTimeout) || hiddenExec.status === "tle";
                const totalRuntime = Number(
                  (visibleRes.totalRuntime + (hiddenExec.totalRuntime || 0)).toFixed(2)
                );

                return {
                  results: combinedResults,
                  status: anyTle ? "tle" : allPassed ? "success" : "failed",
                  totalRuntime,
                  allPassed,
                  logs: [...visibleRes.logs, ...hiddenExec.logs],
                  errorSummary: anyTle
                    ? "Time Limit Exceeded on hidden test case."
                    : allPassed
                    ? undefined
                    : `${combinedResults.filter((r) => r.passed).length}/${combinedResults.length} test cases passed.`,
                };
              }
            }
          }
        } catch {
          // If hidden-test server endpoint is unreachable, return visible execution result cleanly
        }
      }

      return visibleRes;
    }

    // 2. Cloud judge execution for compiled & systems languages (C, C++, Java, Rust, Go, etc.)
    judge0Runner.setLanguage(language);
    return await judge0Runner.executeJudge({
      code,
      slug: problem.slug,
      mode,
      customInput,
    });
  };

  const handleRunSampleTests = async () => {
    const editableContent = lockedBounds.isLocked ? studentSlotCode : code;
    if (!editableContent.trim()) {
      setMobileTab("results");
      updateResultsState({ isCollapsed: false });
      setIsShakingResults(true);
      setTimeout(() => setIsShakingResults(false), 450);
      setResults({
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: "Your code is empty. Write your solution first.",
      });
      return;
    }

    setIsRunning(true);
    setMobileTab("results");
    updateResultsState({ isCollapsed: false });

    const sampleCases = problem.testCases.filter((tc) => !tc.isHidden);

    try {
      const res = await runWithLanguage(
        sampleCases,
        "run",
        showCustomInput && customInputText.trim() ? customInputText : undefined
      );
      setResults(res);
      if (!res.allPassed) {
        setIsShakingResults(true);
        setTimeout(() => setIsShakingResults(false), 450);
      }
    } catch (e: any) {
      setIsShakingResults(true);
      setTimeout(() => setIsShakingResults(false), 450);
      setResults({
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: e?.message || "Execution failed",
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    const editableContent = lockedBounds.isLocked ? studentSlotCode : code;
    if (!editableContent.trim()) {
      setMobileTab("results");
      updateResultsState({ isCollapsed: false });
      setIsShakingResults(true);
      setTimeout(() => setIsShakingResults(false), 450);
      setResults({
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: "Your code is empty. Write your solution first.",
      });
      return;
    }

    setIsRunning(true);
    setMobileTab("results");
    updateResultsState({ isCollapsed: false });

    try {
      const res = await runWithLanguage(problem.testCases, "submit");
      setResults(res);

      recordSubmission(
        problem.slug,
        problem.title,
        language,
        res.status === "success" ? "passed" : res.status === "tle" ? "tle" : "failed",
        res.totalRuntime,
        code
      );

      if (mockTestConfig?.onAttemptUpdate) {
        const passedCount = res.results?.filter((r) => r.passed).length ?? 0;
        const totalCount = res.results?.length ?? problem.testCases.length;
        mockTestConfig.onAttemptUpdate({
          slug: problem.slug,
          verdict: res.allPassed
            ? "Accepted"
            : res.status === "tle"
            ? "Time Limit Exceeded"
            : res.status === "error"
            ? "Error"
            : "Wrong Answer",
          passedCount,
          totalCount,
          runtimeMs: res.totalRuntime,
        });
      }

      if (res.allPassed) {
        markProblemSolved(problem.slug, problem.title, language, res.totalRuntime, code);
        setLastPassedRuntime(res.totalRuntime);
        if (!mockTestConfig) {
          setCelebrationOpen(true);
        }
      } else {
        setIsShakingResults(true);
        setTimeout(() => setIsShakingResults(false), 450);
      }
    } catch (e: any) {
      setIsShakingResults(true);
      setTimeout(() => setIsShakingResults(false), 450);
      if (mockTestConfig?.onAttemptUpdate) {
        mockTestConfig.onAttemptUpdate({
          slug: problem.slug,
          verdict: "Error",
          passedCount: 0,
          totalCount: problem.testCases.length,
          runtimeMs: 0,
        });
      }
      setResults({
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: e?.message || "Submit failed",
      });
    } finally {
      setIsRunning(false);
    }
  };

  const visibleTestResults = useMemo(() => {
    if (!results?.results) return undefined;
    return results.results
      .filter((r) => {
        const tc = problem.testCases.find((t) => t.id === r.testCaseId);
        return tc && !tc.isHidden;
      })
      .map((r) => {
        const tc = problem.testCases.find((t) => t.id === r.testCaseId);
        return {
          id: r.testCaseId,
          input: tc ? JSON.stringify(tc.input) : "",
          expected: tc ? JSON.stringify(tc.expected) : "",
          actual: JSON.stringify(r.actual),
          passed: r.passed,
          errorMessage: r.error,
        };
      });
  }, [results, problem.testCases]);

  const hasLockedRegionError = useMemo(
    () =>
      starterParts
        ? isErrorInLockedRegion(results, code, starterParts, editFullFile)
        : false,
    [results, code, starterParts, editFullFile]
  );

  useEffect(() => {
    if (!problem || mockTestConfig) {
      setActiveEditorContext(null);
      return;
    }
    setActiveEditorContext({
      slug: problem.slug,
      language,
      code: (hasLockedRegionError || editFullFile ? code : studentSlotCode).slice(0, 4000),
    });
    return () => setActiveEditorContext(null);
  }, [problem, mockTestConfig, language, code, studentSlotCode, hasLockedRegionError, editFullFile, setActiveEditorContext]);

  const isSolved = Boolean(solvedProblems[problem.slug]);
  const currentLangConfig = LANGUAGES_MAP[language] || LANGUAGES_MAP["python3"];

  return (
    <div
      className={`flex flex-col w-full ${
        isFullscreen
          ? "fixed inset-0 z-50 bg-background"
          : mockTestConfig
          ? "h-full min-h-[600px]"
          : "min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)]"
      }`}
    >
      {/* Top Breadcrumb & Navigation Bar */}
      <div className="border-b border-surface-border bg-surface/80 backdrop-blur-md px-4 py-2.5 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-3">
          {!mockTestConfig && (
            <>
              <Link
                href="/problems"
                className="flex items-center gap-1 text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Problems</span>
              </Link>
              <span className="text-slate-400 dark:text-gray-600">|</span>
            </>
          )}
          <span className="text-slate-600 dark:text-gray-400 font-semibold">#{problem.id}</span>
          <span className="text-slate-900 dark:text-white font-medium truncate max-w-[200px] sm:max-w-none">
            {problem.title}
          </span>
          <DifficultyBadge difficulty={problem.difficulty} />
          {isSolved && (
            <span className="hidden sm:inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              <span>Solved</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLeftTab("hints");
              setMobileTab("hints");
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold text-forge-cyan bg-forge-cyan/10 border border-forge-cyan/30 hover:bg-forge-cyan/20 active:scale-95 transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span className="hidden sm:inline">Get AI Hint</span>
            <span className="sm:hidden">Hint</span>
          </button>

          {!mockTestConfig && prevSlug && (
            <Link
              href={`/problems/${prevSlug}`}
              title="Previous Problem"
              className="p-1.5 rounded-lg border border-surface-border text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white hover:border-gray-500 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </Link>
          )}
          {!mockTestConfig && nextSlug && (
            <Link
              href={`/problems/${nextSlug}`}
              title="Next Problem"
              className="p-1.5 rounded-lg border border-surface-border text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white hover:border-gray-500 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex border-b border-surface-border bg-surface/90 text-xs font-mono overflow-x-auto">
        <button
          onClick={() => setMobileTab("description")}
          className={`flex-1 py-2.5 px-2 text-center font-medium border-b-2 transition-colors whitespace-nowrap ${
            mobileTab === "description"
              ? "border-forge-cyan text-forge-cyan bg-surface-secondary/50 font-semibold"
              : "border-transparent text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          Description
        </button>
        <button
          onClick={() => setMobileTab("hints")}
          className={`flex-1 py-2.5 px-2 text-center font-medium border-b-2 transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
            mobileTab === "hints"
              ? "border-forge-cyan text-forge-cyan bg-surface-secondary/50 font-semibold"
              : "border-transparent text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          <Sparkles className="w-3 h-3 text-forge-cyan" />
          <span>Hints</span>
        </button>
        <button
          onClick={() => setMobileTab("editor")}
          className={`flex-1 py-2.5 px-2 text-center font-medium border-b-2 transition-colors whitespace-nowrap ${
            mobileTab === "editor"
              ? "border-forge-cyan text-forge-cyan bg-surface-secondary/50 font-semibold"
              : "border-transparent text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          Code
        </button>
        <button
          onClick={() => setMobileTab("results")}
          className={`flex-1 py-2.5 px-2 text-center font-medium border-b-2 transition-colors whitespace-nowrap ${
            mobileTab === "results"
              ? "border-forge-cyan text-forge-cyan bg-surface-secondary/50 font-semibold"
              : "border-transparent text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          Results {results ? `(${results.allPassed ? "Pass" : "Fail"})` : ""}
        </button>
        <button
          onClick={() => setMobileTab("scratchpad")}
          className={`flex-1 py-2.5 px-2 text-center font-medium border-b-2 transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
            mobileTab === "scratchpad"
              ? "border-forge-cyan text-forge-cyan bg-surface-secondary/50 font-semibold"
              : "border-transparent text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          <span>Scratchpad</span>
        </button>
      </div>

      {/* Main Split Grid Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left Column: Problem Description, Examples, Hints */}
        <div
          className={`lg:col-span-5 border-r border-surface-border p-4 sm:p-6 overflow-y-auto space-y-5 ${
            mobileTab === "description" || mobileTab === "hints" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Left Column Tab Switcher */}
          <div className="flex items-center gap-2 pb-2 border-b border-surface-border">
            <button
              type="button"
              onClick={() => {
                setLeftTab("description");
                setMobileTab("description");
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                leftTab === "description" && mobileTab !== "hints"
                  ? "bg-surface-secondary text-slate-900 dark:text-white font-bold border border-surface-border shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Problem Description
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftTab("hints");
                setMobileTab("hints");
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                leftTab === "hints" || mobileTab === "hints"
                  ? "bg-forge-cyan/15 text-forge-cyan font-bold border border-forge-cyan/30 shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-forge-cyan"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-forge-cyan" />
              <span>AI Hint Ladder</span>
            </button>
          </div>

          {leftTab === "hints" || mobileTab === "hints" ? (
            <AIHintPanel
              problem={problem}
              currentCode={hasLockedRegionError || editFullFile ? code : studentSlotCode}
              codeLanguage={language}
              visibleTests={visibleTestResults}
              isProblemSolved={isSolved}
            />
          ) : (
            <div className="space-y-6">
              {/* Tags */}
              <div className="flex flex-wrap gap-1.5">
                {problem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-surface-secondary border border-surface-border text-slate-600 dark:text-gray-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Description */}
              <div className="prose dark:prose-invert prose-sm max-w-none text-slate-800 dark:text-gray-300 leading-relaxed space-y-4">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{problem.description}</ReactMarkdown>
              </div>

              {/* Examples */}
              <div className="space-y-4 pt-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono uppercase tracking-wider">
                  Examples
                </h3>
                {problem.examples.map((ex, i) => (
                  <div
                    key={ex.id || i}
                    className="p-3.5 rounded-xl border border-surface-border bg-surface-secondary/40 font-mono text-xs space-y-1.5"
                  >
                    <div className="text-slate-600 dark:text-gray-400 font-semibold">Example {i + 1}:</div>
                    <div>
                      <span className="text-slate-500 dark:text-gray-400">Input: </span>
                      <span className="text-slate-900 dark:text-gray-200">{ex.input}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-gray-400">Output: </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{ex.output}</span>
                    </div>
                    {ex.explanation && (
                      <div className="pt-1 text-slate-600 dark:text-gray-400 text-[11px] leading-relaxed">
                        <span className="text-slate-500 dark:text-gray-400">Explanation: </span>
                        {ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div className="space-y-2 pt-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono uppercase tracking-wider">
                  Constraints
                </h3>
                <ul className="list-disc list-inside space-y-1 font-mono text-xs text-slate-600 dark:text-gray-400">
                  {problem.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              {/* Need a hint CTA Banner */}
              <div className="p-4 rounded-xl border border-forge-cyan/30 bg-forge-cyan/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-forge-cyan" />
                    <span>Need algorithmic guidance?</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-gray-400">
                    Unlock 4 progressive hint levels (Nudge, Analogy, Approach, Skeleton) with zero spoilers.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("hints");
                    setMobileTab("hints");
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-forge-cyan text-white dark:text-background font-bold text-xs font-mono shrink-0 shadow-neon-cyan hover:scale-[1.02] active:scale-95 transition-transform"
                >
                  Open AI Hints
                </button>
              </div>

              {/* Collapsible Handcrafted Hints */}
              {problem.hints && problem.hints.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-surface-border">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-forge-amber" />
                    <span>Quick Hints ({problem.hints.length})</span>
                  </h3>
                  <div className="space-y-2">
                    {problem.hints.map((hint, idx) => {
                      const isOpen = openHints[idx];
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-surface-border bg-surface-secondary/30 overflow-hidden"
                        >
                          <button
                            onClick={() =>
                              setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-mono font-medium text-slate-700 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white transition-colors"
                          >
                            <span>Hint {idx + 1}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-slate-500 dark:text-gray-400 transition-transform ${
                                isOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-3.5 pb-3 pt-1 text-xs text-slate-700 dark:text-gray-300 font-sans leading-relaxed border-t border-surface-border/50">
                              {hint}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Code Editor & Results */}
        <div
          ref={rightColRef}
          className={`lg:col-span-7 flex flex-col bg-surface/30 overflow-hidden ${
            mobileTab === "description" || mobileTab === "hints" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Editor Header Bar */}
          <div className="border-b border-surface-border bg-surface/90 px-4 py-2 flex flex-wrap items-center justify-between gap-3 relative z-30">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase text-slate-500 dark:text-gray-400 hidden sm:inline flex items-center gap-1">
                <Code2 className="w-3.5 h-3.5 text-forge-cyan" />
                <span>Code</span>
              </span>

              {/* Searchable Language Modal Picker Trigger */}
              <button
                type="button"
                onClick={() => setIsLangModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border hover:border-forge-cyan/50 text-xs font-mono font-semibold text-slate-900 dark:text-white hover:text-forge-cyan transition-all shadow-sm"
              >
                <span>{currentLangConfig?.label || "Python 3"}</span>
                <span className="text-[10px] text-slate-500 dark:text-gray-400 font-normal hidden sm:inline">
                  ({currentLangConfig?.version || "3.12"})
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-gray-400" />
              </button>

              <LanguageSelectorModal
                isOpen={isLangModalOpen}
                onClose={() => setIsLangModalOpen(false)}
                selectedLanguage={language}
                onSelectLanguage={handleSelectLanguage}
                hasIoSpec={hasIoSpec}
              />

              {/* Status / Runtime Badge */}
              {language === "python3" || language === "python" ? (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-secondary border border-surface-border text-[11px] font-mono">
                  {pyodideStatus === "loading" ? (
                    <>
                      <Loader2 className="w-3 h-3 text-forge-amber animate-spin" />
                      <span className="text-forge-amber hidden sm:inline">Loading Pyodide 3.12...</span>
                    </>
                  ) : pyodideStatus === "ready" ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-forge-green" />
                      <span className="text-slate-700 dark:text-gray-300 hidden sm:inline">Pyodide 3.12 Ready</span>
                    </>
                  ) : pyodideStatus === "error" ? (
                    <>
                      <AlertTriangle className="w-3 h-3 text-rose-500" />
                      <span className="text-rose-500 hidden sm:inline">Pyodide load failed</span>
                      <button
                        type="button"
                        onClick={() => pythonRunner.retryPreload()}
                        className="underline text-forge-cyan ml-1 hover:text-white"
                        title="Retry loading Pyodide"
                      >
                        Retry
                      </button>
                    </>
                  ) : (
                    <>
                      <Cpu className="w-3 h-3 text-slate-400 dark:text-gray-500" />
                      <span className="text-slate-600 dark:text-gray-400 hidden sm:inline">Pyodide Standby</span>
                    </>
                  )}
                </div>
              ) : language === "javascript" || language === "typescript" ? (
                <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-[11px] font-mono text-forge-cyan">
                  <span className="w-1.5 h-1.5 rounded-full bg-forge-cyan" />
                  <span>0ms Sandbox Ready</span>
                </div>
              ) : (
                <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Cloud {currentLangConfig?.version || "Ready"}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetCode}
                title="Reset Code Template"
                className="flex items-center gap-1 text-xs font-mono text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white px-2.5 py-1 rounded-md hover:bg-surface-secondary transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Editor"}
                className="p-1.5 text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white rounded-md hover:bg-surface-secondary transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Quick Keys Mobile Toolbar */}
          <MobileToolbar
            onInsertSymbol={(symbol) => {
              editorRef.current?.insertText(symbol);
            }}
          />

          {/* I/O Boilerplate Controls Bar (Shown for structured head+slot+tail problems) */}
          {starterParts?.hasLockableRegions && (
            <div className="border-b border-surface-border bg-surface/65 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {lockedBounds.isLocked ? (
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-gray-300 truncate">
                    <Lock className="w-3 h-3 text-forge-cyan shrink-0" />
                    <span className="truncate">
                      {lockedBlockNotice
                        ? "I/O boilerplate is read-only. Enable 'Edit full file' to unlock."
                        : "I/O code locked"}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 truncate">
                    <Unlock className="w-3 h-3 shrink-0" />
                    <span className="truncate">Full file unlocked</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {lockedBounds.isLocked && (
                  <button
                    type="button"
                    aria-pressed={showIoCode}
                    onClick={handleToggleShowIo}
                    className={`min-h-[44px] sm:min-h-[28px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan ${
                      showIoCode
                        ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/40 font-semibold"
                        : "bg-surface-secondary/70 text-slate-600 dark:text-gray-300 border-surface-border hover:text-slate-950 dark:hover:text-white"
                    }`}
                  >
                    {showIoCode ? (
                      <EyeOff className="w-3 h-3 shrink-0" />
                    ) : (
                      <Eye className="w-3 h-3 shrink-0" />
                    )}
                    <span>Show I/O code</span>
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={editFullFile}
                  onClick={handleToggleEditFullFile}
                  className={`min-h-[44px] sm:min-h-[28px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan ${
                    editFullFile
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-semibold"
                      : "bg-surface-secondary/70 text-slate-600 dark:text-gray-300 border-surface-border hover:text-slate-950 dark:hover:text-white"
                  }`}
                >
                  {editFullFile ? (
                    <Unlock className="w-3 h-3 shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" />
                  )}
                  <span>Edit full file</span>
                </button>
              </div>
            </div>
          )}

          {migrationNote && (
            <div className="bg-amber-500/10 border-b border-amber-500/30 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-sans text-amber-800 dark:text-amber-200 shrink-0">
              <span>{migrationNote}</span>
              <button
                type="button"
                onClick={() => setMigrationNote(null)}
                className="text-xs font-mono underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Middle Area: CodeMirror 6 Editor & Desktop Scratchpad Drawer / Mobile Scratchpad View */}
          <div
            ref={middleContainerRef}
            className="flex-1 min-h-[260px] flex flex-col overflow-hidden relative"
          >
            {/* Mobile Scratchpad View (Shown on small screens when Scratchpad tab is active) */}
            <div
              className={`lg:hidden h-full w-full flex-col min-h-0 overflow-hidden ${
                mobileTab === "scratchpad" ? "flex" : "hidden"
              }`}
            >
              <Scratchpad
                slug={problem.slug}
                problemTags={problem.tags}
                isMobile={true}
              />
            </div>

            {/* CodeMirror 6 Editor Container */}
            <div
              className={`min-h-0 overflow-hidden flex flex-col bg-surface/20 ${
                mobileTab === "scratchpad" || mobileTab === "results"
                  ? "hidden lg:flex"
                  : "flex"
              }`}
              style={{
                flex:
                  drawerState.isCollapsed || isFullscreen
                    ? "1 1 0%"
                    : drawerState.isMaximized
                    ? `1 1 ${Math.max(MIN_EDITOR_HEIGHT, containerHeight - maxDrawerHeight - 8)}px`
                    : `1 1 ${Math.max(MIN_EDITOR_HEIGHT, containerHeight - effectiveDrawerHeight - 8)}px`,
                minHeight: `${MIN_EDITOR_HEIGHT}px`,
              }}
            >
              <CodeEditor
                ref={editorRef}
                value={code}
                onChange={handleCodeChange}
                language={language}
                height="100%"
                className="h-full w-full flex-1 min-h-0"
                lockedHeadLen={lockedBounds.headLen}
                lockedTailLen={lockedBounds.tailLen}
                isLocked={lockedBounds.isLocked}
                foldLocked={!showIoCode}
                cursorOffsetInSlot={starterParts?.cursorOffsetInSlot ?? 0}
                onRequestUnfoldIo={() => {
                  setShowIoCode(true);
                  try {
                    localStorage.setItem("cf-editor-show-io-v1", "true");
                  } catch {}
                }}
                onLockedEditBlocked={handleLockedEditBlocked}
              />
            </div>

            {/* Desktop Draggable Divider (Hidden when drawer is collapsed) */}
            {!drawerState.isCollapsed && !isFullscreen && (
              <div
                role="separator"
                tabIndex={0}
                aria-orientation="horizontal"
                aria-label="Resize Scratchpad drawer"
                aria-valuenow={drawerState.isMaximized ? maxDrawerHeight : effectiveDrawerHeight}
                aria-valuemin={MIN_DRAWER_HEIGHT}
                aria-valuemax={maxDrawerHeight}
                onPointerDown={handleDividerPointerDown}
                onPointerMove={handleDividerPointerMove}
                onPointerUp={handleDividerPointerUp}
                onKeyDown={handleDividerKeyDown}
                className="hidden lg:flex items-center justify-center h-2 w-full bg-surface-border/50 hover:bg-forge-cyan/40 active:bg-forge-cyan cursor-row-resize select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan transition-colors group z-20 shrink-0"
                title="Drag to resize Scratchpad (Arrow keys to resize, Enter to toggle)"
              >
                <div className="w-12 h-1 rounded-full bg-slate-400 dark:bg-gray-500 group-hover:bg-forge-cyan transition-colors" />
              </div>
            )}

            {/* Desktop Collapsible & Vertically Resizable Scratchpad Drawer */}
            {!isFullscreen && (
              <div
                className="hidden lg:flex flex-col shrink-0 overflow-hidden z-10 transition-[height] duration-75"
                style={{
                  height: drawerState.isCollapsed
                    ? "40px"
                    : drawerState.isMaximized
                    ? `${maxDrawerHeight}px`
                    : `${effectiveDrawerHeight}px`,
                }}
              >
                <Scratchpad
                  slug={problem.slug}
                  problemTags={problem.tags}
                  isMobile={false}
                  isCollapsed={drawerState.isCollapsed}
                  isMaximized={drawerState.isMaximized}
                  onToggleCollapse={handleToggleDrawerCollapse}
                  onToggleMaximize={handleToggleDrawerMaximize}
                />
              </div>
            )}
          </div>

          {/* Action Execution Bar */}
          <div className="border-t border-b border-surface-border bg-surface/90 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap shrink-0">
            <span className="text-[11px] font-mono text-slate-500 dark:text-gray-400 hidden sm:inline">
              Runtime:{" "}
              {language === "python3" || language === "python"
                ? "Python 3.12 (Zero-Cost In-Browser WASM)"
                : language === "javascript"
                ? "Node.js 22.8 / Sandboxed Web Worker"
                : language === "typescript"
                ? "TypeScript 5.6.2 (Browser Sandbox)"
                : `${currentLangConfig?.label} ${currentLangConfig?.version || ""} (Isolated Judge)`}
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => setShowCustomInput((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-medium transition-colors border ${
                  showCustomInput
                    ? "bg-forge-cyan/15 text-forge-cyan border-forge-cyan/40"
                    : "text-slate-600 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white border-surface-border hover:bg-surface-secondary"
                }`}
                title="Test with custom stdin"
              >
                <span>Custom Input</span>
              </button>

              <button
                type="button"
                onClick={handleRunSampleTests}
                disabled={isRunning}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold font-mono text-slate-700 hover:text-slate-950 dark:text-gray-200 bg-surface-secondary border border-surface-border hover:border-forge-cyan/40 hover:text-forge-cyan active:scale-95 transition-all disabled:opacity-50"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-forge-cyan" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{showCustomInput && customInputText.trim() ? "Run Custom" : "Run Tests"}</span>
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isRunning}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold font-mono text-white dark:text-background bg-forge-cyan shadow-neon-cyan hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 font-bold"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white dark:text-background" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Submit Solution</span>
              </button>
            </div>
          </div>

          {/* Collapsible Custom Input Drawer */}
          {showCustomInput && (
            <div className="p-2.5 bg-surface/90 border-b border-surface-border space-y-1 font-mono text-xs shrink-0 max-h-28 overflow-hidden">
              <div className="flex items-center justify-between text-slate-600 dark:text-gray-400 text-[11px]">
                <span className="font-semibold text-forge-cyan">Custom Standard Input (stdin):</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomInputText("")}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-gray-200 transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-gray-200 transition-colors"
                    title="Close Custom Input"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <textarea
                value={customInputText}
                onChange={(e) => setCustomInputText(e.target.value)}
                placeholder="Enter custom input tokens or lines..."
                rows={2}
                className="w-full p-2 rounded-lg bg-surface-secondary/70 border border-surface-border text-slate-900 dark:text-white focus:outline-none focus:border-forge-cyan font-mono text-xs resize-none"
              />
            </div>
          )}

          {/* Draggable Divider between Editor/Action Bar and Results Panel (Desktop) */}
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label="Resize results panel"
            aria-valuenow={resultsState.isCollapsed ? 40 : effectiveResultsHeight}
            aria-valuemin={minResultsHeight}
            aria-valuemax={maxResultsHeight}
            onPointerDown={handleResultsDividerPointerDown}
            onPointerMove={handleResultsDividerPointerMove}
            onPointerUp={handleResultsDividerPointerUp}
            onDoubleClick={handleResultsDividerDoubleClick}
            onKeyDown={handleResultsDividerKeyDown}
            className="hidden lg:flex items-center justify-center h-2 w-full bg-surface-border/50 hover:bg-forge-cyan/40 active:bg-forge-cyan cursor-row-resize select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan transition-colors group z-20 shrink-0"
            title="Drag to resize Results Panel (Double-click to reset, Arrow keys to resize, Enter to toggle)"
          >
            <div className="w-12 h-1 rounded-full bg-slate-400 dark:bg-gray-500 group-hover:bg-forge-cyan transition-colors" />
          </div>

          {/* Test Results & Console Panel */}
          <div
            className={`shrink-0 overflow-hidden border-t border-surface-border transition-[height] duration-75 ${
              isShakingResults ? "animate-shake" : ""
            } ${
              mobileTab === "editor" || mobileTab === "scratchpad" ? "hidden lg:flex flex-col" : "flex flex-col"
            }`}
            style={{
              height: resultsState.isCollapsed
                ? "40px"
                : `${effectiveResultsHeight}px`,
            }}
          >
            <TestResultsPanel
              response={results}
              isRunning={isRunning}
              sampleTestCases={problem.testCases.filter((tc) => !tc.isHidden)}
              onGoToLine={(line, col) => editorRef.current?.goToLine(line, col)}
              onExplainError={() => {
                setLeftTab("hints");
                setMobileTab("hints");
              }}
              onRetry={handleRunSampleTests}
              isCollapsed={resultsState.isCollapsed}
              onToggleCollapse={handleToggleResultsCollapse}
              lockedRegionError={hasLockedRegionError}
            />
          </div>
        </div>
      </div>

      {/* Fullscreen Code Editor Overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col">
          {/* Top Fullscreen Bar */}
          <div className="border-b border-surface-border bg-surface/95 backdrop-blur-md px-4 py-2.5 flex items-center justify-between z-10 shrink-0">
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-forge-cyan" />
                <span>{problem.title}</span>
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-gray-400 hidden sm:inline">
                ({currentLangConfig?.label || language})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500 dark:text-gray-400 hidden sm:inline">
                Press <kbd className="px-1.5 py-0.5 rounded bg-surface-secondary border border-surface-border text-[10px]">Esc</kbd> to exit
              </span>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border hover:bg-surface hover:border-forge-cyan text-xs font-mono text-slate-700 dark:text-gray-200 transition-colors"
                title="Exit Fullscreen (Esc)"
              >
                <Minimize2 className="w-3.5 h-3.5 text-forge-cyan" />
                <span>Exit Fullscreen</span>
              </button>
            </div>
          </div>

          {/* Fullscreen Code Editor Body */}
          <div className="flex-1 min-h-0 bg-surface/10">
            <CodeEditor
              ref={editorRef}
              value={code}
              onChange={handleCodeChange}
              language={language}
              height="100%"
              className="h-full w-full"
              lockedHeadLen={lockedBounds.headLen}
              lockedTailLen={lockedBounds.tailLen}
              isLocked={lockedBounds.isLocked}
              foldLocked={!showIoCode}
              cursorOffsetInSlot={starterParts?.cursorOffsetInSlot ?? 0}
              onRequestUnfoldIo={() => {
                setShowIoCode(true);
                try {
                  localStorage.setItem("cf-editor-show-io-v1", "true");
                } catch {}
              }}
              onLockedEditBlocked={handleLockedEditBlocked}
            />
          </div>

          {/* Floating Run & Submit Bar at Bottom */}
          <div className="border-t border-surface-border bg-surface/95 backdrop-blur-md px-6 py-3 flex items-center justify-between gap-4 shrink-0 shadow-2xl">
            <span className="text-xs font-mono text-slate-500 dark:text-gray-400">
              Runtime: {currentLangConfig?.label}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleRunSampleTests}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold font-mono text-slate-700 hover:text-slate-950 dark:text-gray-200 bg-surface-secondary border border-surface-border hover:border-forge-cyan/40 hover:text-forge-cyan active:scale-95 transition-all disabled:opacity-50"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-forge-cyan" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>Run Tests</span>
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold font-mono text-white dark:text-background bg-forge-cyan shadow-neon-cyan hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 font-bold"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white dark:text-background" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Submit Solution</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Celebration Confetti & Dialog on Accepted Solution */}
      <CelebrationOverlay
        isOpen={celebrationOpen}
        onClose={() => setCelebrationOpen(false)}
        problemTitle={problem.title}
        runtime={lastPassedRuntime}
        nextSlug={nextSlug}
        hintsUsed={hintsUsed}
      />
    </div>
  );
}
