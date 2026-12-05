"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { Github, Loader2, Terminal, X, AlertCircle, RotateCcw } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useEffects } from "@/components/effects/EffectsContext";

interface WelcomeGateDialogProps {
  githubEnabled: boolean;
  googleEnabled: boolean;
  onChooseGuest: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function WelcomeGateDialog({
  githubEnabled,
  googleEnabled,
  onChooseGuest,
}: WelcomeGateDialogProps) {
  const { config, isReducedMotionSystem } = useEffects();
  const shouldAnimate =
    !isReducedMotionSystem && config.level !== "off" && config.scrollAnimations;

  const [entered, setEntered] = useState<boolean>(!shouldAnimate);
  const [loadingProvider, setLoadingProvider] = useState<"github" | "google" | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [lastProvider, setLastProvider] = useState<"github" | "google">("github");

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const restoreFocus = useCallback(() => {
    const prev = previousFocusRef.current;
    window.requestAnimationFrame(() => {
      if (prev && document.contains(prev) && typeof prev.focus === "function") {
        prev.focus({ preventScroll: true });
      }
    });
  }, []);

  const handleCloseAsGuest = useCallback(() => {
    restoreFocus();
    onChooseGuest();
  }, [onChooseGuest, restoreFocus]);

  // Entrance frame, initial focus, scroll lock, and Escape + focus trap
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlPaddingRight = html.style.paddingRight;
    const prevBodyOverflow = body.style.overflow;
    const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      html.style.paddingRight = `${scrollbarWidth}px`;
    }

    let rafId = 0;
    rafId = window.requestAnimationFrame(() => {
      setEntered(true);
      primaryButtonRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleCloseAsGuest();
        return;
      }

      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!active || !dialogRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
        return;
      }

      if (e.shiftKey) {
        if (active === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);
      html.style.overflow = prevHtmlOverflow;
      html.style.paddingRight = prevHtmlPaddingRight;
      body.style.overflow = prevBodyOverflow;
    };
  }, [handleCloseAsGuest]);

  const handleOAuthSignIn = async (provider: "github" | "google") => {
    setAuthError(null);
    setLastProvider(provider);
    setLoadingProvider(provider);

    try {
      const { signIn, getProviders } = await import("next-auth/react");
      const currentUrl =
        `${window.location.pathname}${window.location.search}` || "/";
      const providers = await getProviders();
      if (!providers || !providers[provider]) {
        setAuthError("Could not start sign-in. Please check your connection and try again.");
        setLoadingProvider(null);
        return;
      }

      const result = (await signIn(provider, {
        redirectTo: currentUrl,
        callbackUrl: currentUrl,
      })) as unknown as { error?: string } | undefined;

      if (result && typeof result === "object" && result.error) {
        setAuthError("Could not start sign-in. Please retry or continue as guest.");
        setLoadingProvider(null);
      }
    } catch {
      setAuthError("Unable to reach the sign-in service right now. Please try again.");
      setLoadingProvider(null);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleCloseAsGuest();
    }
  };

  return (
    <div
      onClick={handleBackdropClick}
      className={`fixed inset-0 z-[70] flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/55 dark:bg-black/75 backdrop-blur-sm ${
        shouldAnimate ? "transition-opacity duration-200 ease-out" : ""
      } ${entered ? "opacity-100" : "opacity-0"}`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-gate-title"
        aria-describedby="welcome-gate-subtitle"
        className={`relative w-full md:max-w-md max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-3xl md:rounded-3xl border border-slate-200 dark:border-forge-cyan/25 bg-white/95 dark:bg-[#0c1122]/95 backdrop-blur-xl px-4 pt-3 pb-5 sm:p-6 shadow-2xl dark:shadow-[0_0_50px_rgba(0,240,255,0.14)] text-slate-900 dark:text-slate-100 ${
          shouldAnimate ? "transition-all duration-200 ease-out" : ""
        } ${
          entered
            ? "opacity-100 translate-y-0 md:scale-100"
            : "opacity-0 translate-y-4 md:translate-y-0 md:scale-95"
        }`}
      >
        {/* Subtle mobile bottom-sheet handle */}
        <div
          aria-hidden="true"
          className="md:hidden mx-auto w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mb-3"
        />

        {/* Close (X) Button */}
        <button
          type="button"
          onClick={handleCloseAsGuest}
          aria-label="Close welcome dialog and continue as guest"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Site Logo & Heading */}
        <div className="flex flex-col items-center text-center pt-1 pb-4 pr-6 pl-6 sm:px-4 space-y-2.5">
          <div className="inline-flex items-center gap-2">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-forge-purple/15 via-surface to-forge-cyan/20 border border-forge-cyan/40 shadow-sm dark:shadow-neon-cyan">
              <Terminal className="w-5 h-5 text-sky-600 dark:text-forge-cyan" aria-hidden="true" />
            </div>
            <span className="text-base font-bold font-mono tracking-tight text-slate-900 dark:text-white">
              {siteConfig.name}
            </span>
          </div>

          <h2
            id="welcome-gate-title"
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Welcome to CodeForge
          </h2>
          <p
            id="welcome-gate-subtitle"
            className="text-sm text-slate-600 dark:text-slate-300"
          >
            Practice coding for placements, free.
          </p>
        </div>

        {/* Inline OAuth Error */}
        {authError && (
          <div
            role="alert"
            className="mb-3.5 p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-snug">{authError}</span>
            </div>
            <button
              type="button"
              onClick={() => handleOAuthSignIn(lastProvider)}
              className="min-h-[44px] px-3 rounded-lg border border-rose-500/40 bg-white/70 dark:bg-white/10 text-rose-900 dark:text-white font-mono font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 hover:bg-white dark:hover:bg-white/20 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5">
          {githubEnabled && (
            <button
              ref={primaryButtonRef}
              type="button"
              disabled={loadingProvider !== null}
              onClick={() => handleOAuthSignIn("github")}
              className="min-h-[48px] w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-forge-cyan dark:text-slate-950 dark:hover:opacity-95 font-mono font-bold text-sm shadow-md dark:shadow-neon-cyan transition-all disabled:opacity-65"
            >
              {loadingProvider === "github" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Connecting to GitHub...</span>
                </>
              ) : (
                <>
                  <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Continue with GitHub</span>
                </>
              )}
            </button>
          )}

          {googleEnabled && (
            <button
              ref={!githubEnabled ? primaryButtonRef : undefined}
              type="button"
              disabled={loadingProvider !== null}
              onClick={() => handleOAuthSignIn("google")}
              className="min-h-[48px] w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-slate-300 dark:border-surface-border bg-slate-50 hover:bg-slate-100 dark:bg-surface-secondary dark:hover:bg-surface-secondary/80 font-mono font-bold text-sm text-slate-900 dark:text-white transition-all disabled:opacity-65"
            >
              {loadingProvider === "google" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-sky-600 dark:text-forge-cyan" aria-hidden="true" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          )}

          {/* Divider */}
          <div className="relative flex items-center py-1" aria-hidden="true">
            <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
            <span className="mx-3 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              or
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
          </div>

          {/* Secondary Guest Button */}
          <button
            type="button"
            disabled={loadingProvider !== null}
            onClick={handleCloseAsGuest}
            className="min-h-[44px] w-full flex items-center justify-center px-4 py-2.5 rounded-xl border border-sky-600/30 dark:border-cyan-400/35 bg-sky-50 hover:bg-sky-100 dark:bg-cyan-400/10 dark:hover:bg-cyan-400/20 text-sky-900 dark:text-cyan-300 font-mono font-bold text-sm transition-colors disabled:opacity-65"
          >
            Continue as guest
          </button>
        </div>

        {/* Honest Note & Legal Links */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 text-center space-y-2">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Guest mode works fully; your progress is saved in this browser. Sign in anytime to sync across devices.
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Link
              href="/privacy"
              className="inline-flex items-center min-h-[44px] px-1.5 text-sky-700 dark:text-forge-cyan underline underline-offset-2 hover:opacity-80"
            >
              Privacy Policy
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href="/terms"
              className="inline-flex items-center min-h-[44px] px-1.5 text-sky-700 dark:text-forge-cyan underline underline-offset-2 hover:opacity-80"
            >
              Terms
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
