"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Github, ShieldCheck, ArrowRight, Loader2, Sparkles } from "lucide-react";

interface SignInClientProps {
  githubEnabled: boolean;
  googleEnabled: boolean;
  authEnabled: boolean;
  callbackUrl: string;
  errorCode?: string;
}

export function SignInClient({
  githubEnabled,
  googleEnabled,
  authEnabled,
  callbackUrl,
  errorCode,
}: SignInClientProps) {
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const handleOAuthSignIn = async (provider: "github" | "google") => {
    setLoadingProvider(provider);
    try {
      await signIn(provider, { redirectTo: callbackUrl });
    } catch {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-surface-border bg-surface/70 p-6 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forge-cyan/10 border border-forge-cyan/30 text-forge-cyan text-xs font-mono uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Optional Cloud Sync</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Sign in to CodeForge
          </h1>
          <p className="text-sm text-slate-600 dark:text-gray-300">
            Sync your solved problems, streaks, test history, and preferences across devices.
          </p>
        </div>

        {errorCode && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-700 dark:text-rose-300"
          >
            Sign-in could not be completed ({errorCode}). Please try again or continue as a guest.
          </div>
        )}

        {authEnabled ? (
          <div className="space-y-3">
            {githubEnabled && (
              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuthSignIn("github")}
                className="min-h-[48px] w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-surface-border bg-surface-secondary hover:border-forge-cyan/60 hover:bg-forge-cyan/10 text-sm font-mono font-bold text-slate-900 dark:text-white transition-all disabled:opacity-60"
              >
                {loadingProvider === "github" ? (
                  <Loader2 className="w-5 h-5 animate-spin text-forge-cyan" />
                ) : (
                  <Github className="w-5 h-5" />
                )}
                <span>Continue with GitHub</span>
              </button>
            )}

            {googleEnabled && (
              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuthSignIn("google")}
                className="min-h-[48px] w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-surface-border bg-surface-secondary hover:border-forge-cyan/60 hover:bg-forge-cyan/10 text-sm font-mono font-bold text-slate-900 dark:text-white transition-all disabled:opacity-60"
              >
                {loadingProvider === "google" ? (
                  <Loader2 className="w-5 h-5 animate-spin text-forge-cyan" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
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
                )}
                <span>Continue with Google</span>
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/60 text-xs text-slate-600 dark:text-gray-300 text-center leading-relaxed">
            OAuth sign-in is not configured on this environment. You can continue using all CodeForge features in Guest Mode with browser storage.
          </div>
        )}

        <div className="pt-2 border-t border-surface-border space-y-3 text-center">
          <Link
            href={callbackUrl || "/"}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-forge-cyan/30 bg-forge-cyan/10 text-forge-cyan text-xs font-mono font-bold hover:bg-forge-cyan/20 transition-colors"
          >
            <span>Continue as guest</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <p className="text-[11px] text-slate-500 dark:text-gray-400 leading-relaxed flex items-start justify-center gap-1.5 text-left">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Signing in stores only your profile info and progress counters (never your code drafts). By continuing, you agree to our{" "}
              <Link href="/privacy" className="underline text-forge-cyan hover:opacity-80">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="/terms" className="underline text-forge-cyan hover:opacity-80">
                Terms of Service
              </Link>
              .
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
