"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  Cloud,
  CheckCircle2,
  Loader2,
  WifiOff,
  LogOut,
  X,
  ArrowRight,
  GitMerge,
} from "lucide-react";
import type { SafeSessionUser } from "@/auth";
import { SyncStatusState, useCodeForgeStore } from "@/store/useCodeForgeStore";
import { localProgressStore, remoteProgressStore } from "@/lib/progress/store";
import { toSyncedProgressPayload } from "@/lib/progress/payload";
import { hasMeaningfulProgress, mergeProgressDocuments } from "@/lib/progress/merge";
import {
  hasNoGateQueryParam,
  hasRecentWelcomeDecision,
  isAutomatedVisitor,
  writeWelcomeGateDecision,
} from "@/components/auth/welcomeGateStorage";

const WelcomeGateDialog = dynamic(
  () => import("@/components/auth/WelcomeGateDialog").then((m) => m.WelcomeGateDialog),
  { ssr: false }
);

interface AuthSyncContextValue {
  authEnabled: boolean;
  user: SafeSessionUser | null;
  syncStatus: SyncStatusState;
  lastSyncedAt: string | null;
  triggerSyncNow: () => Promise<void>;
  openSignOutModal: () => void;
}

const AuthSyncContext = createContext<AuthSyncContextValue>({
  authEnabled: false,
  user: null,
  syncStatus: "idle",
  lastSyncedAt: null,
  triggerSyncNow: async () => {},
  openSignOutModal: () => {},
});

export function useAuthSync() {
  return useContext(AuthSyncContext);
}

const GUEST_BANNER_DISMISSED_KEY = "codeforge_signin_banner_dismissed_v1";

function getMergePromptKey(userId: string) {
  return `codeforge_guest_merged_for_${userId}`;
}

function getDirtyFlagKey(userId: string) {
  return `codeforge_sync_dirty_${userId}`;
}

interface ProgressSyncProviderProps {
  children: React.ReactNode;
}

export function ProgressSyncProvider({
  children,
}: ProgressSyncProviderProps) {
  const pathname = usePathname();
  const [authEnabled, setAuthEnabled] = useState<boolean>(false);
  const [githubEnabled, setGithubEnabled] = useState<boolean>(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean>(false);
  const [user, setUser] = useState<SafeSessionUser | null>(null);
  const [authResolved, setAuthResolved] = useState<boolean>(false);
  const [showMergePrompt, setShowMergePrompt] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [clearOnSignOut, setClearOnSignOut] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(true);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  const {
    syncStatus,
    lastSyncedAt,
    mutationVersion,
    switchUserStore,
    applyMergedProgress,
    setSyncMeta,
    clearBrowserProgress,
  } = useCodeForgeStore();

  const initializedUidRef = useRef<string | null | undefined>(undefined);
  const lastSeenMutationRef = useRef<number>(mutationVersion);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFocusPullRef = useRef<number>(0);
  const isSyncingRef = useRef<boolean>(false);

  // Fetch runtime auth availability & current user (non-blocking; guest mode works immediately)
  useEffect(() => {
    let active = true;
    fetch("/api/auth/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data && typeof data === "object") {
          setAuthEnabled(Boolean(data.authEnabled));
          setGithubEnabled(Boolean(data.github));
          setGoogleEnabled(Boolean(data.google));
          setUser(data.user || null);
        }
        setAuthResolved(true);
      })
      .catch(() => {
        if (active) setAuthResolved(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Check guest banner dismissal (including 30-day welcome guest choice)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const dismissedBanner = localStorage.getItem(GUEST_BANNER_DISMISSED_KEY) === "1";
      const dismissedWelcome = hasRecentWelcomeDecision();
      setBannerDismissed(dismissedBanner || dismissedWelcome);
    } catch {
      setBannerDismissed(false);
    }
  }, []);

  // Schedule one-time Welcome dialog strictly on home page (/) for eligible visitors
  useEffect(() => {
    const isHomePage = pathname === "/";
    const hasProvider = githubEnabled || googleEnabled;

    if (!isHomePage || !authResolved || !authEnabled || !hasProvider || user) {
      setWelcomeOpen(false);
      return;
    }

    if (hasNoGateQueryParam() || isAutomatedVisitor() || hasRecentWelcomeDecision()) {
      setWelcomeOpen(false);
      if (hasRecentWelcomeDecision()) {
        setBannerDismissed(true);
      }
      return;
    }

    const isMobileViewport = window.matchMedia("(max-width: 767px)").matches;
    if (!isMobileViewport) {
      const timer = window.setTimeout(() => {
        setWelcomeOpen(true);
      }, 1000);
      return () => {
        window.clearTimeout(timer);
      };
    }

    let triggered = false;
    const triggerOpen = () => {
      if (triggered) return;
      triggered = true;
      window.clearTimeout(timer);
      window.removeEventListener("scroll", triggerOpen);
      setWelcomeOpen(true);
    };

    const timer = window.setTimeout(triggerOpen, 6000);
    window.addEventListener("scroll", triggerOpen, { passive: true, once: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", triggerOpen);
    };
  }, [pathname, authResolved, authEnabled, githubEnabled, googleEnabled, user]);

  const handleWelcomeChooseGuest = useCallback(() => {
    writeWelcomeGateDecision("guest");
    setWelcomeOpen(false);
    setBannerDismissed(true);
  }, []);

  const performPullAndMerge = useCallback(
    async (uid: string, includeGuestData: boolean) => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      setSyncMeta({ syncStatus: "syncing" });

      try {
        const pull = await remoteProgressStore.pullFromServer();
        if (pull.unauthorized) {
          setSyncMeta({ syncStatus: "idle" });
          return;
        }
        if (pull.offline || !pull.ok) {
          setSyncMeta({ syncStatus: "offline" });
          return;
        }

        const userLocal = localProgressStore.load(uid);
        let combinedLocal = toSyncedProgressPayload(userLocal);

        if (includeGuestData) {
          const guestLocal = toSyncedProgressPayload(localProgressStore.load(null));
          combinedLocal = mergeProgressDocuments(combinedLocal, guestLocal);
        }

        const merged = mergeProgressDocuments(combinedLocal, pull.data);
        const mergedJson = JSON.stringify(merged);
        const remoteJson = JSON.stringify(pull.data);
        const isDirtyLocal =
          includeGuestData ||
          pull.version === 0 ||
          mergedJson !== remoteJson ||
          localStorage.getItem(getDirtyFlagKey(uid)) === "1";

        if (isDirtyLocal && hasMeaningfulProgress(merged)) {
          const push = await remoteProgressStore.pushToServer(
            { ...userLocal, ...merged },
            pull.version
          );
          if (push.ok) {
            const finalDoc = push.mergedData || merged;
            applyMergedProgress(finalDoc, push.version, push.updatedAt || new Date().toISOString());
            setSyncMeta({ syncStatus: "saved" });
            try {
              localStorage.removeItem(getDirtyFlagKey(uid));
            } catch {}
          } else {
            applyMergedProgress(merged, pull.version, pull.updatedAt || null);
            setSyncMeta({ syncStatus: "offline" });
            try {
              localStorage.setItem(getDirtyFlagKey(uid), "1");
            } catch {}
          }
        } else {
          applyMergedProgress(merged, pull.version, pull.updatedAt || null);
          setSyncMeta({ syncStatus: "saved" });
          try {
            localStorage.removeItem(getDirtyFlagKey(uid));
          } catch {}
        }
      } finally {
        isSyncingRef.current = false;
      }
    },
    [applyMergedProgress, setSyncMeta]
  );

  const pushCurrentState = useCallback(
    async (options?: { keepalive?: boolean }) => {
      if (!user) return;
      const uid = user.id;
      const state = useCodeForgeStore.getState();
      if (state.activeUserId !== uid) return;

      const currentDoc = localProgressStore.load(uid);
      if (!hasMeaningfulProgress(toSyncedProgressPayload(currentDoc)) && state.remoteVersion === 0) {
        return;
      }

      setSyncMeta({ syncStatus: "syncing" });
      const res = await remoteProgressStore.pushToServer(currentDoc, state.remoteVersion, options);

      if (res.ok) {
        if (res.mergedData) {
          applyMergedProgress(
            res.mergedData,
            res.version,
            res.updatedAt || new Date().toISOString()
          );
        } else {
          setSyncMeta({
            remoteVersion: res.version,
            lastSyncedAt: res.updatedAt || new Date().toISOString(),
          });
        }
        setSyncMeta({ syncStatus: "saved" });
        try {
          localStorage.removeItem(getDirtyFlagKey(uid));
        } catch {}
      } else if (res.offline) {
        setSyncMeta({ syncStatus: "offline" });
        try {
          localStorage.setItem(getDirtyFlagKey(uid), "1");
        } catch {}
      }
    },
    [user, applyMergedProgress, setSyncMeta]
  );

  // Switch between guest store and signed-in user store cleanly
  useEffect(() => {
    const uid = user?.id || null;
    if (initializedUidRef.current === uid) return;
    initializedUidRef.current = uid;

    switchUserStore(uid);
    lastSeenMutationRef.current = useCodeForgeStore.getState().mutationVersion;

    if (!uid) {
      setShowMergePrompt(false);
      return;
    }

    // Check if local guest progress exists and prompt hasn't been answered for this user yet
    let alreadyPrompted = false;
    try {
      alreadyPrompted = localStorage.getItem(getMergePromptKey(uid)) === "1";
    } catch {}

    const guestDoc = toSyncedProgressPayload(localProgressStore.load(null));
    if (!alreadyPrompted && hasMeaningfulProgress(guestDoc)) {
      setShowMergePrompt(true);
      // Pull remote state silently into background first without merging guest data yet
      performPullAndMerge(uid, false);
    } else {
      try {
        localStorage.setItem(getMergePromptKey(uid), "1");
      } catch {}
      performPullAndMerge(uid, false);
    }
  }, [user, switchUserStore, performPullAndMerge]);

  // Debounced push (3 seconds) whenever user mutates progress while signed in
  useEffect(() => {
    if (!user) return;
    if (mutationVersion === lastSeenMutationRef.current) return;
    lastSeenMutationRef.current = mutationVersion;

    try {
      localStorage.setItem(getDirtyFlagKey(user.id), "1");
    } catch {}

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      pushCurrentState();
    }, 3000);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [mutationVersion, user, pushCurrentState]);

  // Flush on tab hide / pagehide, and pull on window focus / reconnect
  useEffect(() => {
    if (!user || typeof window === "undefined") return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        const isDirty = localStorage.getItem(getDirtyFlagKey(user.id)) === "1";
        if (isDirty) {
          pushCurrentState({ keepalive: true });
        }
      }
    };

    const handlePageHide = () => {
      const isDirty = localStorage.getItem(getDirtyFlagKey(user.id)) === "1";
      if (isDirty) {
        pushCurrentState({ keepalive: true });
      }
    };

    const handleFocus = () => {
      const now = Date.now();
      if (now - lastFocusPullRef.current < 15000) return;
      lastFocusPullRef.current = now;
      performPullAndMerge(user.id, false);
    };

    const handleOnline = () => {
      performPullAndMerge(user.id, false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
    };
  }, [user, pushCurrentState, performPullAndMerge]);

  const handleConfirmMerge = async () => {
    if (!user) return;
    try {
      localStorage.setItem(getMergePromptKey(user.id), "1");
    } catch {}
    setShowMergePrompt(false);
    await performPullAndMerge(user.id, true);
  };

  const handleSkipMerge = () => {
    if (!user) return;
    try {
      localStorage.setItem(getMergePromptKey(user.id), "1");
    } catch {}
    setShowMergePrompt(false);
  };

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(GUEST_BANNER_DISMISSED_KEY, "1");
    } catch {}
  };

  const handleSignOutConfirm = async () => {
    setIsSigningOut(true);
    try {
      if (user) {
        const isDirty = localStorage.getItem(getDirtyFlagKey(user.id)) === "1";
        if (isDirty) {
          await Promise.race([
            pushCurrentState({ keepalive: true }),
            new Promise((r) => setTimeout(r, 1500)),
          ]);
        }
      }

      if (clearOnSignOut) {
        clearBrowserProgress(user?.id);
      } else {
        switchUserStore(null);
      }
    } catch {}

    try {
      const { signOut: authSignOut } = await import("next-auth/react");
      await authSignOut({ redirectTo: "/" });
    } catch {
      window.location.href = "/";
    }
  };

  // Never show guest banner inside editor (/problems/[slug]), during tests (/tests), or auth/legal pages
  const isDistractionFreeRoute =
    (pathname.startsWith("/problems/") && pathname !== "/problems") ||
    pathname.startsWith("/tests") ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms");

  // Evaluated strictly after client auth resolution (authResolved is false on SSR/hydration)
  const welcomeWillScheduleOnHome =
    authResolved &&
    pathname === "/" &&
    authEnabled &&
    (githubEnabled || googleEnabled) &&
    !user &&
    !hasNoGateQueryParam() &&
    !isAutomatedVisitor() &&
    !hasRecentWelcomeDecision();

  const showGuestBanner =
    authResolved &&
    authEnabled &&
    !user &&
    !bannerDismissed &&
    !welcomeOpen &&
    !welcomeWillScheduleOnHome &&
    !isDistractionFreeRoute;

  return (
    <AuthSyncContext.Provider
      value={{
        authEnabled,
        user,
        syncStatus,
        lastSyncedAt,
        triggerSyncNow: async () => {
          if (user) await performPullAndMerge(user.id, false);
        },
        openSignOutModal: () => {
          setClearOnSignOut(false);
          setShowSignOutModal(true);
        },
      }}
    >
      {/* Dismissible Guest Banner */}
      {showGuestBanner && (
        <div className="border-b border-forge-cyan/25 bg-forge-cyan/10 dark:bg-forge-cyan/5 px-4 py-2 text-xs font-mono">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-800 dark:text-gray-200">
              <Cloud className="w-4 h-4 text-forge-cyan shrink-0" />
              <span>Sign in to save your progress across devices</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/sign-in"
                className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-forge-cyan text-white dark:text-background font-bold hover:opacity-90 transition-opacity"
              >
                <span>Sign in</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Dismiss sign-in reminder"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-gray-400 hover:bg-surface-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-time Guest Progress Merge Prompt */}
      {showMergePrompt && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="merge-progress-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-3xl border border-forge-cyan/40 bg-surface p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-forge-cyan">
              <GitMerge className="w-5 h-5" />
              <h2 id="merge-progress-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Merge this browser&apos;s progress into your account?
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">
              We found local guest progress saved in this browser. Merging combines your solved challenges, test history, streaks, and settings without overwriting existing account records.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleSkipMerge}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={handleConfirmMerge}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
              >
                Merge Progress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal (Shared Computer Clear Checkbox) */}
      {showSignOutModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-3xl border border-surface-border bg-surface p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
              <LogOut className="w-5 h-5 text-forge-cyan" />
              <h2 id="signout-dialog-title" className="text-lg font-bold">
                Sign out of CodeForge?
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-gray-300">
              Your synced progress stays safely stored in your account. You can continue using CodeForge in guest mode afterward.
            </p>
            <label className="min-h-[44px] flex items-start gap-2.5 p-3 rounded-xl border border-surface-border bg-surface-secondary/50 cursor-pointer text-xs text-slate-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={clearOnSignOut}
                onChange={(e) => setClearOnSignOut(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-forge-cyan rounded"
              />
              <span>
                Also clear this browser&apos;s progress (use this on shared computers)
              </span>
            </label>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSigningOut}
                onClick={() => setShowSignOutModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSigningOut}
                onClick={handleSignOutConfirm}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-forge-cyan text-white dark:text-background text-xs font-mono font-bold shadow-neon-cyan"
              >
                {isSigningOut && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-time Optional Welcome Dialog (Home page only, lazy-loaded client-only) */}
      {welcomeOpen && pathname === "/" && authEnabled && !user && (githubEnabled || googleEnabled) && (
        <WelcomeGateDialog
          githubEnabled={githubEnabled}
          googleEnabled={googleEnabled}
          onChooseGuest={handleWelcomeChooseGuest}
        />
      )}

      {children}
    </AuthSyncContext.Provider>
  );
}

/**
 * Reusable compact Sync Status Chip shown in Dashboard & Navbar.
 */
export function SyncStatusChip({ compact = false }: { compact?: boolean }) {
  const { authEnabled, user, syncStatus, triggerSyncNow } = useAuthSync();

  if (!authEnabled || !user) return null;

  if (syncStatus === "syncing") {
    return (
      <span
        aria-live="polite"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-forge-cyan/30 bg-forge-cyan/10 text-forge-cyan text-[11px] font-mono font-medium"
      >
        <Loader2 className="w-3 h-3 animate-spin" />
        <span>Syncing...</span>
      </span>
    );
  }

  if (syncStatus === "offline") {
    return (
      <button
        type="button"
        onClick={triggerSyncNow}
        title="Click to retry cloud sync"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-medium hover:bg-amber-500/20 transition-colors"
      >
        <WifiOff className="w-3 h-3" />
        <span>{compact ? "Offline" : "Offline, will sync later"}</span>
      </button>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-medium"
    >
      <CheckCircle2 className="w-3 h-3" />
      <span>{compact ? "Synced" : "Saved to your account"}</span>
    </span>
  );
}
