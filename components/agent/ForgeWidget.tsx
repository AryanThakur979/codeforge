"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Bot,
  Code2,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useEffects } from "@/components/effects/EffectsContext";
import { buildCompactProgressSummary } from "@/lib/agent/progressSummary";
import { ForgeApiResponse, ForgeChatMessage, ForgeLanguage } from "@/lib/agent/types";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { ForgeMessageRenderer } from "./ForgeMessageRenderer";

const POS_STORAGE_KEY = "cf-forge-pos-v1";
const LANG_STORAGE_KEY = "cf-forge-lang-v1";
const SEEN_STORAGE_KEY = "cf-forge-seen-v1";
const CHAT_SESSION_KEY = "cf-forge-chat-v1";
const BUTTON_SIZE = 52;
const MAX_CHAT_HISTORY = 8;

const HIDDEN_ROUTE_PREFIXES = [
  "/sign-in",
  "/account",
  "/admin",
  "/privacy",
  "/terms",
];

const QUICK_REPLIES: Array<{ label: string; prompt: string }> = [
  { label: "Aaj kya practice karoon?", prompt: "Aaj kya practice karoon?" },
  { label: "Mera weak topic kya hai?", prompt: "Mera weak topic kya hai?" },
  { label: "7 din ka plan banao", prompt: "7 din ka plan banao" },
  { label: "Is problem mein hint do", prompt: "Is problem mein hint do" },
];

function clampPosition(x: number, y: number, vw: number, vh: number) {
  const minX = 8;
  const maxX = Math.max(8, vw - BUTTON_SIZE - 8);
  const minY = 72; // Keep below h-16 (64px) navbar + breathing room
  const maxY = Math.max(minY, vh - BUTTON_SIZE - (vw < 480 ? 84 : 16));
  return {
    x: Math.min(Math.max(Math.round(x), minX), maxX),
    y: Math.min(Math.max(Math.round(y), minY), maxY),
  };
}

function getDefaultPosition(vw: number, vh: number) {
  if (vw < 480) {
    return clampPosition(12, vh - BUTTON_SIZE - 88, vw, vh);
  }
  return clampPosition(16, 76, vw, vh);
}

export function ForgeWidget() {
  const pathname = usePathname() || "/";
  const { config, isReducedMotionSystem } = useEffects();
  const {
    solvedProblems,
    submissions,
    activityDays,
    isTimedTestActive,
    isEditorFullscreen,
    activeEditorContext,
  } = useCodeForgeStore();

  const effectsOff = isReducedMotionSystem || config.level === "off";
  const isRouteHidden = HIDDEN_ROUTE_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isHidden = isRouteHidden || isTimedTestActive || isEditorFullscreen;

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === "undefined") return { x: 16, y: 76 };
    return getDefaultPosition(window.innerWidth, window.innerHeight);
  });
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => {
    if (typeof window === "undefined") return { w: 1280, h: 720 };
    return { w: window.innerWidth, h: window.innerHeight };
  });
  const [visualViewportHeight, setVisualViewportHeight] = useState<number | null>(
    null
  );
  const [language, setLanguage] = useState<ForgeLanguage>("hinglish");
  const [includeCode, setIncludeCode] = useState(false);
  const [showNotifDot, setShowNotifDot] = useState(false);
  const [messages, setMessages] = useState<ForgeChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorState, setErrorState] = useState<{
    text: string;
    lastFailedPrompt?: string;
  } | null>(null);
  const [typedRevealState, setTypedRevealState] = useState<{
    id: string;
    shownLength: number;
  } | null>(null);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 16,
    originY: 76,
  });

  // Load persisted settings, position, and session chat once on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ w: vw, h: vh });

    try {
      const savedPos = localStorage.getItem(POS_STORAGE_KEY);
      if (savedPos) {
        const parsed = JSON.parse(savedPos);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          setPos(clampPosition(parsed.x, parsed.y, vw, vh));
        } else {
          setPos(getDefaultPosition(vw, vh));
        }
      } else {
        setPos(getDefaultPosition(vw, vh));
      }
    } catch {
      setPos(getDefaultPosition(vw, vh));
    }

    try {
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === "english" || savedLang === "hinglish") {
        setLanguage(savedLang);
      }
    } catch {
      // ignore storage failure
    }

    try {
      if (!localStorage.getItem(SEEN_STORAGE_KEY)) {
        setShowNotifDot(true);
      }
    } catch {
      // ignore
    }

    try {
      const rawChat = sessionStorage.getItem(CHAT_SESSION_KEY);
      if (rawChat) {
        const parsedChat = JSON.parse(rawChat);
        if (Array.isArray(parsedChat)) {
          setMessages(parsedChat.slice(-MAX_CHAT_HISTORY));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Clamp circle inside viewport on resize & track virtual keyboard via visualViewport
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });
      setPos((prev) => clampPosition(prev.x, prev.y, vw, vh));
    };

    const handleVisualViewport = () => {
      if (window.visualViewport) {
        setVisualViewportHeight(Math.round(window.visualViewport.height));
      }
    };

    window.addEventListener("resize", handleResize);
    window.visualViewport?.addEventListener("resize", handleVisualViewport);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleVisualViewport);
    };
  }, []);

  // Close panel automatically when entering hidden states (timed test, auth routes, fullscreen)
  useEffect(() => {
    if (isHidden && open) {
      setOpen(false);
    }
  }, [isHidden, open]);

  // Persist last 8 messages in sessionStorage only
  useEffect(() => {
    try {
      sessionStorage.setItem(
        CHAT_SESSION_KEY,
        JSON.stringify(messages.slice(-MAX_CHAT_HISTORY))
      );
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  // Smooth progressive text reveal on newly added assistant reply
  useEffect(() => {
    if (!typedRevealState) return;
    const msg = messages.find((m) => m.id === typedRevealState.id);
    if (!msg || typedRevealState.shownLength >= msg.content.length) {
      setTypedRevealState(null);
      return;
    }

    const timer = window.setTimeout(() => {
      setTypedRevealState((prev) =>
        prev ? { ...prev, shownLength: prev.shownLength + 18 } : null
      );
    }, 18);

    return () => window.clearTimeout(timer);
  }, [typedRevealState, messages]);

  // Auto-scroll chat history
  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({
        behavior: effectsOff ? "auto" : "smooth",
      });
    }
  }, [messages, open, isSending, typedRevealState, effectsOff]);

  // Focus input when opening; handle Escape & focus trap inside dialog
  useEffect(() => {
    if (!open) return;

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        window.setTimeout(() => buttonRef.current?.focus(), 0);
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const progressSummary = useMemo(
    () =>
      buildCompactProgressSummary({
        solvedProblems,
        submissions,
        activityDays,
      }),
    [solvedProblems, submissions, activityDays]
  );

  const persistPos = (next: { x: number; y: number }) => {
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && showNotifDot) {
        setShowNotifDot(false);
        try {
          localStorage.setItem(SEEN_STORAGE_KEY, "1");
        } catch {
          // ignore
        }
      }
      if (!next) {
        window.setTimeout(() => buttonRef.current?.focus(), 0);
      }
      return next;
    });
  };

  // Drag handling on the circular button
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const clamped = clampPosition(
      drag.originX + dx,
      drag.originY + dy,
      viewport.w,
      viewport.h
    );
    setPos(clamped);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (drag.moved) {
      persistPos(pos);
    } else {
      handleToggleOpen();
    }
  };

  const handleCircleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = 16;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    if (e.key === "ArrowRight") dx = step;
    if (e.key === "ArrowUp") dy = -step;
    if (e.key === "ArrowDown") dy = step;

    if (dx !== 0 || dy !== 0) {
      e.preventDefault();
      const next = clampPosition(pos.x + dx, pos.y + dy, viewport.w, viewport.h);
      setPos(next);
      persistPos(next);
    }
  };

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const next: ForgeLanguage = prev === "hinglish" ? "english" : "hinglish";
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim().slice(0, 500);
    if (!trimmed || isSending) return;

    setErrorState(null);
    const userMsg: ForgeChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };

    const nextHistory = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1200),
    }));

    setMessages((prev) => [...prev, userMsg].slice(-MAX_CHAT_HISTORY));
    setInput("");
    setIsSending(true);

    try {
      const onProblemRoute = pathname.startsWith("/problems/");
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: nextHistory,
          context: {
            pathname,
            problemSlug: onProblemRoute ? activeEditorContext?.slug : undefined,
            selectedLanguage: onProblemRoute ? activeEditorContext?.language : undefined,
            progressSummary,
            includeCode: Boolean(includeCode && onProblemRoute && activeEditorContext?.code),
            code:
              includeCode && onProblemRoute && activeEditorContext?.code
                ? activeEditorContext.code.slice(0, 4000)
                : undefined,
          },
        }),
      });

      if (!res.ok) {
        setErrorState({
          text:
            language === "hinglish"
              ? "Forge se connect karne me dikkat hui. Neeche Retry dabao."
              : "Could not reach Forge right now. Click Retry to try again.",
          lastFailedPrompt: trimmed,
        });
        return;
      }

      const data = (await res.json()) as ForgeApiResponse;
      const msgId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantMsg: ForgeChatMessage = {
        id: msgId,
        role: "assistant",
        content: data.reply,
        actions: data.actions,
        source: data.source,
        isFallback: data.isFallback,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg].slice(-MAX_CHAT_HISTORY));
      if (!effectsOff && data.reply.length > 24) {
        setTypedRevealState({ id: msgId, shownLength: 24 });
      }
    } catch {
      setErrorState({
        text:
          language === "hinglish"
            ? "Network error aaya. Internet check karke Retry karo."
            : "Network error while contacting Forge. Check your connection and retry.",
        lastFailedPrompt: trimmed,
      });
    } finally {
      setIsSending(false);
    }
  };

  if (isHidden) {
    return null;
  }

  const isMobile = viewport.w < 640;
  const panelWidth = 380;
  const panelEstimatedH = Math.min(Math.round(viewport.h * 0.7), 560);

  // Desktop anchoring next to the draggable circle, clipped inside viewport
  const desktopPanelLeft =
    pos.x + BUTTON_SIZE + 12 + panelWidth <= viewport.w - 8
      ? pos.x + BUTTON_SIZE + 12
      : Math.max(8, pos.x - panelWidth - 12);
  const desktopPanelTop = Math.min(
    Math.max(72, pos.y),
    Math.max(72, viewport.h - panelEstimatedH - 12)
  );

  const onProblemPage = pathname.startsWith("/problems/") && Boolean(activeEditorContext?.slug);
  const visibleQuickReplies = onProblemPage
    ? QUICK_REPLIES
    : QUICK_REPLIES.filter((q) => q.label !== "Is problem mein hint do");

  return (
    <>
      {/* Draggable Floating Circle Launcher */}
      <div
        className="fixed z-[55]"
        style={{
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          touchAction: "none",
        }}
      >
        <div className="relative group">
          {/* Outer soft glow & pulse */}
          {!effectsOff && (
            <div
              aria-hidden="true"
              className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan-400/35 via-purple-500/30 to-pink-500/35 blur-md opacity-75 animate-forge-pulse pointer-events-none"
            />
          )}

          {/* Animated conic gradient border */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-full p-[2px] pointer-events-none ${
              effectsOff ? "" : "animate-forge-ring"
            }`}
            style={{
              background:
                "conic-gradient(from 0deg, #00f0ff, #9d00ff, #ff007a, #00f0ff)",
            }}
          />

          <button
            ref={buttonRef}
            type="button"
            aria-label="Open Forge assistant"
            aria-expanded={open}
            aria-controls="forge-dialog-panel"
            title="Ask Forge (drag or use arrow keys to move)"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={handleCircleKeyDown}
            onClick={(e) => {
              // Keyboard Enter/Space trigger (pointer taps are handled in onPointerEnd)
              if (e.detail === 0) handleToggleOpen();
            }}
            className="relative w-[52px] h-[52px] min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center bg-white/90 dark:bg-[#0c1122]/90 backdrop-blur-xl text-slate-900 dark:text-white shadow-lg border border-white/40 dark:border-white/10 cursor-grab active:cursor-grabbing transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 select-none"
          >
            <Bot className="w-6 h-6 text-cyan-600 dark:text-forge-cyan" />
            {showNotifDot && (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-pink-500 ring-2 ring-white dark:ring-[#0c1122]"
              />
            )}
          </button>

          {/* Tooltip */}
          {!open && (
            <div
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-md border border-white/10 hidden sm:block"
            >
              Ask Forge
            </div>
          )}
        </div>
      </div>

      {/* Mobile Backdrop */}
      {open && isMobile && (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[58] bg-black/50 backdrop-blur-[2px]"
        />
      )}

      {/* Chat Dialog Panel */}
      {open && (
        <div
          id="forge-dialog-panel"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Forge AI Assistant"
          style={
            isMobile
              ? {
                  maxHeight: visualViewportHeight
                    ? `${Math.max(300, visualViewportHeight - 36)}px`
                    : "82dvh",
                }
              : {
                  left: `${desktopPanelLeft}px`,
                  top: `${desktopPanelTop}px`,
                  width: `${panelWidth}px`,
                  maxHeight: "min(70vh, 560px)",
                }
          }
          className={
            isMobile
              ? "fixed inset-x-0 bottom-0 z-[60] flex flex-col rounded-t-3xl border-t border-surface-border bg-white/95 dark:bg-[#0c1122]/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
              : "fixed z-[60] max-w-[calc(100vw-16px)] flex flex-col rounded-2xl border border-surface-border bg-white/95 dark:bg-[#0c1122]/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
          }
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-surface-border bg-surface-secondary/60">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500/20 via-purple-500/20 to-pink-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-cyan-600 dark:text-forge-cyan" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  Forge
                </div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  Placement Mentor
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleLanguage}
                aria-label={`Switch reply language (currently ${language})`}
                className="min-h-[44px] px-2.5 rounded-lg border border-surface-border bg-surface/80 hover:border-cyan-500/40 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                {language === "hinglish" ? "Hinglish" : "English"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorState(null);
                }}
                aria-label="Clear chat history"
                title="Clear chat"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-surface-secondary text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleOpen}
                aria-label="Close Forge assistant"
                title="Close (Esc)"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-surface-secondary text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Optional Include-My-Code Toggle (default OFF) */}
          {onProblemPage && (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-surface-border bg-surface-secondary/30 text-[11px]">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeCode}
                  onChange={(e) => setIncludeCode(e.target.checked)}
                  className="w-4 h-4 rounded border-surface-border accent-cyan-500"
                />
                <Code2 className="w-3.5 h-3.5 text-cyan-600 dark:text-forge-cyan" />
                <span className="font-medium">Include my code</span>
              </label>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {includeCode ? "Sent on send (max 4k)" : "Stays in browser"}
              </span>
            </div>
          )}

          {/* Message List */}
          <div
            aria-live="polite"
            className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 min-h-[200px]"
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-1">
                <div className="rounded-2xl border border-surface-border bg-surface-secondary/50 p-3 text-[12.5px] leading-relaxed text-slate-700 dark:text-slate-200">
                  {language === "hinglish"
                    ? "Namaste! Main Forge hoon. DSA concepts, Big-O, study plan, ya kisi problem me hint chahiye toh poochho — main solve karne me step-by-step help karunga."
                    : "Hi! I'm Forge, your placement mentor on CodeForge. Ask me about DSA intuition, Big-O, a study plan, or your progress!"}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {visibleQuickReplies.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => sendMessage(chip.prompt)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/15 text-xs font-medium text-cyan-700 dark:text-forge-cyan transition-colors text-left"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isRevealing = typedRevealState && typedRevealState.id === msg.id;
                const displayContent = isRevealing
                  ? msg.content.slice(0, typedRevealState.shownLength)
                  : msg.content;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={
                        msg.role === "user"
                          ? "max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-gradient-to-r from-cyan-600 to-purple-600 text-white text-[13px] leading-relaxed shadow-sm"
                          : "max-w-[95%] rounded-2xl rounded-bl-sm px-3.5 py-2.5 border border-surface-border bg-surface-secondary/75"
                      }
                    >
                      {msg.role === "user" ? (
                        <span className="whitespace-pre-wrap break-words">{msg.content}</span>
                      ) : (
                        <ForgeMessageRenderer
                          content={displayContent}
                          actions={isRevealing ? undefined : msg.actions}
                          onNavigate={() => {
                            if (isMobile) setOpen(false);
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 border border-surface-border bg-surface-secondary/75 text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-2">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Forge is thinking...</span>
                </div>
              </div>
            )}

            {errorState && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                <span>{errorState.text}</span>
                {errorState.lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => sendMessage(errorState.lastFailedPrompt!)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 font-semibold shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-surface-border bg-surface-secondary/40 space-y-1.5"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 500))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                rows={1}
                maxLength={500}
                placeholder={
                  language === "hinglish"
                    ? "DSA, plan, ya hint poochho..."
                    : "Ask about DSA, study plan, or hint..."
                }
                aria-label="Message Forge assistant"
                className="flex-1 min-h-[44px] max-h-24 resize-none rounded-xl border border-surface-border bg-surface px-3 py-2.5 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-cyan-500/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSending || input.trim().length === 0}
                aria-label="Send message"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
              <span>Forge is AI and can make mistakes.</span>
              <span className="font-mono">{input.length}/500</span>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
