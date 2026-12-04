"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signOut as authSignOut } from "next-auth/react";
import {
  User,
  Download,
  Trash2,
  LogOut,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useAuthSync, SyncStatusChip } from "@/components/auth/ProgressSyncProvider";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";

interface AccountClientProps {
  profile: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    provider: string;
    createdAt: string | null;
    lastSyncAt: string | null;
    progressVersion: number;
  };
}

export function AccountClient({ profile }: AccountClientProps) {
  const { lastSyncedAt, triggerSyncNow, openSignOutModal } = useAuthSync();
  const { exportData, clearBrowserProgress } = useCodeForgeStore();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);

  const effectiveLastSync = lastSyncedAt || profile.lastSyncAt;
  const initials = (profile.name || "U").trim().charAt(0).toUpperCase();

  const handleDownloadData = async () => {
    setDownloading(true);
    try {
      let jsonStr = exportData();
      try {
        const res = await fetch("/api/progress", { cache: "no-store" });
        if (res.ok) {
          const remote = await res.json();
          jsonStr = JSON.stringify(
            {
              account: {
                provider: profile.provider,
                name: profile.name,
                email: profile.email,
                createdAt: profile.createdAt,
              },
              serverVersion: remote.version,
              syncedAt: remote.updatedAt,
              progress: remote.data,
            },
            null,
            2
          );
        }
      } catch {}

      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codeforge-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncingNow(true);
    try {
      await triggerSyncNow();
    } finally {
      setSyncingNow(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm permanent account removal.');
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setDeleteError(err?.error || "Could not delete account. Please retry.");
        setIsDeleting(false);
        return;
      }

      clearBrowserProgress(profile.id);
      await authSignOut({ redirectTo: "/" });
    } catch {
      setDeleteError("Network error while deleting account.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-3xl border border-surface-border bg-surface/60 p-6 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
          <div className="flex items-center gap-4">
            {profile.image ? (
              <img
                src={profile.image}
                alt={profile.name || "Account avatar"}
                className="w-16 h-16 rounded-full object-cover border-2 border-forge-cyan/40 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-forge-cyan/15 border-2 border-forge-cyan/40 flex items-center justify-center text-xl font-bold font-mono text-forge-cyan shrink-0">
                {initials}
              </div>
            )}

            <div className="space-y-1 min-w-0">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                {profile.name || "CodeForge Learner"}
              </h1>
              {profile.email && (
                <p className="text-xs font-mono text-slate-500 dark:text-gray-400 truncate">
                  {profile.email}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-secondary border border-surface-border text-[11px] font-mono text-slate-700 dark:text-gray-300 capitalize">
                  <User className="w-3 h-3 text-forge-cyan" />
                  <span>{profile.provider} Account</span>
                </span>
                <SyncStatusChip />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openSignOutModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200 hover:border-forge-cyan/50 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>

        {/* Sync Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/40 space-y-1">
            <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">
              Last Synced
            </div>
            <div className="text-sm font-mono font-bold text-slate-900 dark:text-white">
              {effectiveLastSync
                ? new Date(effectiveLastSync).toLocaleString()
                : "Not synced yet"}
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-surface-border bg-surface-secondary/40 space-y-1">
            <div className="text-xs font-mono text-slate-500 dark:text-gray-400 uppercase">
              Privacy Scope
            </div>
            <div className="text-xs text-slate-700 dark:text-gray-300 flex items-center gap-1.5 pt-0.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Progress &amp; settings synced • Code drafts stay local only</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncingNow}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-forge-cyan/30 bg-forge-cyan/10 text-forge-cyan text-xs font-mono font-bold hover:bg-forge-cyan/20 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${syncingNow ? "animate-spin" : ""}`} />
            <span>Sync Now</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadData}
            disabled={downloading}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-slate-800 dark:text-gray-200 text-xs font-mono font-semibold hover:border-forge-cyan/40 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? "Preparing JSON..." : "Download my data"}</span>
          </button>

          <Link
            href="/dashboard"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-slate-800 dark:text-gray-200 text-xs font-mono font-semibold hover:border-forge-cyan/40 transition-colors"
          >
            <span>Open Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              <span>Delete Account &amp; Cloud Data</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-gray-400">
              Permanently deletes your user record and all synced progress from our database. This action cannot be undone.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmDeleteOpen(true);
              setConfirmText("");
              setDeleteError(null);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold transition-colors shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete my account</span>
          </button>
        </div>
      </div>

      {/* Confirm Account Delete Modal */}
      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-3xl border border-rose-500/40 bg-surface p-6 space-y-4 shadow-2xl">
            <h3 id="delete-account-title" className="text-lg font-bold text-rose-600 dark:text-rose-400">
              Confirm Permanent Account Deletion
            </h3>
            <p className="text-sm text-slate-600 dark:text-gray-300">
              This will permanently remove your account and synced progress row from Neon Postgres and clear local progress in this browser. Type <strong className="font-mono text-slate-900 dark:text-white">DELETE</strong> to confirm.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm account deletion"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-surface-border bg-surface-secondary font-mono text-sm"
            />
            {deleteError && (
              <div className="text-xs font-mono text-rose-600 dark:text-rose-400">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-surface-border bg-surface-secondary text-xs font-mono font-semibold text-slate-700 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteAccount}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
