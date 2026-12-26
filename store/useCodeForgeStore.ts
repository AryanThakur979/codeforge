"use client";

import { create } from "zustand";
import { SupportedLanguage } from "@/types/problem";
import { TestHistoryRecord } from "@/types/testLab";
import {
  GUEST_STORAGE_KEY,
  LocalFullProgress,
  localProgressStore,
} from "@/lib/progress/store";
import {
  SyncedProgressDocument,
  SyncedSettings,
  toSyncedProgressPayload,
} from "@/lib/progress/payload";
import { isLegacySolutionDraft } from "@/lib/draftMigrationHashes";
import type { Problem } from "@/types/problem";
import { assembleFullCode, extractSlotFromFullDocument, getStarterParts } from "@/lib/templateModel";

export const DRAFT_KEY_PREFIX = "cf-draft-v3-";
export const DRAFT_MODE_KEY_PREFIX = "cf-draft-mode-v3-";
export const LEGACY_V2_DRAFT_PREFIX = "cf-draft-v2-";

export function getDraftStorageKey(slug: string, language: string): string {
  return `${DRAFT_KEY_PREFIX}${slug}-${language}`;
}

export function getDraftModeStorageKey(slug: string, language: string): string {
  return `${DRAFT_MODE_KEY_PREFIX}${slug}-${language}`;
}

function scrubLegacyDraftMap(
  drafts: Record<string, Record<string, string>> | undefined
): Record<string, Record<string, string>> {
  const cleaned: Record<string, Record<string, string>> = {};
  if (!drafts || typeof drafts !== "object") return cleaned;
  for (const [slug, byLang] of Object.entries(drafts)) {
    if (!byLang || typeof byLang !== "object") continue;
    for (const [lang, val] of Object.entries(byLang)) {
      if (typeof val === "string" && !isLegacySolutionDraft(val)) {
        if (!cleaned[slug]) cleaned[slug] = {};
        cleaned[slug][lang] = val;
      }
    }
  }
  return cleaned;
}

export interface SubmissionRecord {
  id: string;
  problemSlug: string;
  problemTitle: string;
  language: SupportedLanguage | string;
  status: "passed" | "failed" | "error" | "tle";
  runtime: number;
  timestamp: string;
  code: string;
}

export interface SolvedProblemRecord {
  slug: string;
  solvedAt: string;
  firstSolvedAt?: string;
  language: string;
  runtime: number;
  attempts?: number;
}

export type SyncStatusState = "idle" | "syncing" | "saved" | "offline";

interface CodeForgeState {
  activeUserId: string | null;
  theme: "dark" | "light";
  toggleTheme: () => void;
  setTheme: (theme: "dark" | "light") => void;

  solvedProblems: Record<string, SolvedProblemRecord>;
  attemptsBySlug: Record<string, number>;
  activityDays: Record<string, number>;
  submissions: SubmissionRecord[];
  userCodeDrafts: Record<string, Record<string, string>>; // local only, never synced
  testHistory: TestHistoryRecord[];
  hintUsage: Record<string, number>;
  settings: Partial<SyncedSettings>;

  syncStatus: SyncStatusState;
  lastSyncedAt: string | null;
  remoteVersion: number;
  mutationVersion: number;

  setSyncMeta: (meta: {
    syncStatus?: SyncStatusState;
    lastSyncedAt?: string | null;
    remoteVersion?: number;
  }) => void;

  switchUserStore: (userId: string | null) => void;
  applyMergedProgress: (
    merged: SyncedProgressDocument,
    remoteVersion: number,
    syncedAt?: string | null
  ) => void;

  markProblemSolved: (
    slug: string,
    problemTitle: string,
    language: SupportedLanguage | string,
    runtime: number,
    code: string
  ) => void;

  recordSubmission: (
    problemSlug: string,
    problemTitle: string,
    language: SupportedLanguage | string,
    status: "passed" | "failed" | "error" | "tle",
    runtime: number,
    code: string
  ) => void;

  saveCodeDraft: (slug: string, language: string, code: string, mode?: "slot" | "full") => void;
  addTestHistory: (record: TestHistoryRecord) => void;
  recordHintUsage: (slug: string, count: number) => void;
  updatePreferredLanguage: (language: string) => void;

  isHydrated: boolean;
  setHydrated: () => void;

  // Ephemeral UI flags for assistant visibility & optional active editor context (never persisted/synced)
  isTimedTestActive: boolean;
  setTimedTestActive: (active: boolean) => void;
  isEditorFullscreen: boolean;
  setEditorFullscreen: (fullscreen: boolean) => void;
  activeEditorContext: { slug: string; language: string; code: string } | null;
  setActiveEditorContext: (ctx: { slug: string; language: string; code: string } | null) => void;

  exportData: () => string;
  importData: (jsonData: string) => boolean;
  resetAllData: () => void;
  clearBrowserProgress: (userId?: string | null) => void;
}

export const STORAGE_KEY = GUEST_STORAGE_KEY;

function collectLocalHintUsage(existing: Record<string, number>): Record<string, number> {
  const result = { ...(existing || {}) };
  if (typeof window === "undefined") return result;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith("codeforge_ai_hints_v2_")) {
        const slug = k.replace("codeforge_ai_hints_v2_", "");
        const parsed = JSON.parse(localStorage.getItem(k) || "[]");
        if (Array.isArray(parsed) && parsed.length > (result[slug] || 0)) {
          result[slug] = parsed.length;
        }
      }
    }
  } catch {}
  return result;
}

function persistState(state: CodeForgeState) {
  const doc: LocalFullProgress = {
    version: 1,
    updatedAt: new Date().toISOString(),
    solvedProblems: state.solvedProblems,
    attemptsBySlug: state.attemptsBySlug,
    activityDays: state.activityDays,
    submissions: state.submissions,
    userCodeDrafts: state.userCodeDrafts,
    testHistory: state.testHistory,
    hintUsage: state.hintUsage,
    settings: state.settings,
  };
  localProgressStore.save(doc, state.activeUserId);
}

export interface LoadedDraftResult {
  fullCode: string;
  slotCode: string;
  isFullFileMode: boolean;
  migrationNote?: string;
}

/**
 * Returns the raw saved draft string (slot in v3, or full document in v2/legacy).
 * Returns empty string ("") if the user explicitly cleared the editor/slot.
 * Returns null ONLY when no draft exists.
 */
export function getSavedDraft(
  slug: string,
  language: string,
  storeDrafts?: Record<string, Record<string, string>>
): string | null {
  if (typeof window !== "undefined") {
    try {
      const v3Key = getDraftStorageKey(slug, language);
      const directV3 = localStorage.getItem(v3Key);
      if (typeof directV3 === "string") {
        if (!isLegacySolutionDraft(directV3)) {
          return directV3;
        }
        localStorage.removeItem(v3Key);
      }

      const v2Key = `${LEGACY_V2_DRAFT_PREFIX}${slug}-${language}`;
      const directV2 = localStorage.getItem(v2Key);
      if (typeof directV2 === "string") {
        if (!isLegacySolutionDraft(directV2)) {
          return directV2;
        }
        localStorage.removeItem(v2Key);
      }

      const legacyKey = `codeforge_draft_${slug}_${language}`;
      const directLegacy = localStorage.getItem(legacyKey);
      if (typeof directLegacy === "string") {
        if (!isLegacySolutionDraft(directLegacy)) {
          return directLegacy;
        }
        localStorage.removeItem(legacyKey);
      }
    } catch {}
  }

  if (storeDrafts?.[slug] && typeof storeDrafts[slug][language] === "string") {
    const candidate = storeDrafts[slug][language];
    if (!isLegacySolutionDraft(candidate)) {
      return candidate;
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.userCodeDrafts?.[slug] &&
          typeof parsed.userCodeDrafts[slug][language] === "string"
        ) {
          const bundled = parsed.userCodeDrafts[slug][language];
          if (!isLegacySolutionDraft(bundled)) {
            return bundled;
          }
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Resolves a problem+language draft into `head + slot + tail` (v3 slot mode),
 * migrates compatible v2/v1 full-file drafts by extracting `slot`,
 * or preserves custom unparseable full-file drafts in unlocked mode with a note.
 */
export function loadResolvedDraft(
  problem: Problem,
  language: string,
  storeDrafts?: Record<string, Record<string, string>>,
  globalEditFullFile: boolean = false
): LoadedDraftResult {
  const parts = getStarterParts(problem, language);
  const slug = problem.slug;

  if (typeof window !== "undefined") {
    try {
      const v3Key = getDraftStorageKey(slug, language);
      const v3ModeKey = getDraftModeStorageKey(slug, language);
      const directV3 = localStorage.getItem(v3Key);
      const savedMode = localStorage.getItem(v3ModeKey);

      if (typeof directV3 === "string") {
        if (isLegacySolutionDraft(directV3)) {
          localStorage.removeItem(v3Key);
          localStorage.removeItem(v3ModeKey);
        } else if (savedMode === "full" && parts.hasLockableRegions) {
          const maybeSlot = extractSlotFromFullDocument(directV3, parts);
          return {
            fullCode: directV3,
            slotCode: maybeSlot ?? directV3,
            isFullFileMode: true,
          };
        } else {
          // v3 slot mode: rebuild head + slot + tail cleanly (even when slot === "")
          return {
            fullCode: assembleFullCode(parts.head, directV3, parts.tail),
            slotCode: directV3,
            isFullFileMode: parts.hasLockableRegions ? globalEditFullFile : false,
          };
        }
      }

      // Check legacy sources (v2 -> storeDrafts -> codeforge_draft_ -> bundled userCodeDrafts)
      const candidates: Array<{ raw: string; sourceKey?: string }> = [];
      const v2Key = `${LEGACY_V2_DRAFT_PREFIX}${slug}-${language}`;
      const directV2 = localStorage.getItem(v2Key);
      if (typeof directV2 === "string") candidates.push({ raw: directV2, sourceKey: v2Key });
      if (storeDrafts?.[slug] && typeof storeDrafts[slug][language] === "string") {
        candidates.push({ raw: storeDrafts[slug][language] });
      }
      const v1Key = `codeforge_draft_${slug}_${language}`;
      const directV1 = localStorage.getItem(v1Key);
      if (typeof directV1 === "string") candidates.push({ raw: directV1, sourceKey: v1Key });

      const bundleRaw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (bundleRaw) {
        const parsed = JSON.parse(bundleRaw);
        const bundled = parsed?.userCodeDrafts?.[slug]?.[language];
        if (typeof bundled === "string") candidates.push({ raw: bundled });
      }

      for (const item of candidates) {
        if (isLegacySolutionDraft(item.raw)) {
          if (item.sourceKey) localStorage.removeItem(item.sourceKey);
          continue;
        }
        if (item.raw === "") {
          localStorage.setItem(v3Key, "");
          localStorage.removeItem(v3ModeKey);
          return {
            fullCode: assembleFullCode(parts.head, "", parts.tail),
            slotCode: "",
            isFullFileMode: parts.hasLockableRegions ? globalEditFullFile : false,
          };
        }
        if (!parts.hasLockableRegions) {
          localStorage.setItem(v3Key, item.raw);
          return {
            fullCode: item.raw,
            slotCode: item.raw,
            isFullFileMode: false,
          };
        }
        const extracted = extractSlotFromFullDocument(item.raw, parts);
        if (extracted !== null) {
          localStorage.setItem(v3Key, extracted);
          localStorage.removeItem(v3ModeKey);
          return {
            fullCode: assembleFullCode(parts.head, extracted, parts.tail),
            slotCode: extracted,
            isFullFileMode: globalEditFullFile,
          };
        }
        // Unparseable custom full-file draft: preserve intact in unlocked mode + inform student
        localStorage.setItem(v3Key, item.raw);
        localStorage.setItem(v3ModeKey, "full");
        return {
          fullCode: item.raw,
          slotCode: item.raw,
          isFullFileMode: true,
          migrationNote:
            "Previous custom full-file draft preserved in unlocked 'Edit full file' mode so none of your code was lost.",
        };
      }
    } catch {}
  }

  return {
    fullCode: parts.fullCode,
    slotCode: parts.slot,
    isFullFileMode: parts.hasLockableRegions ? globalEditFullFile : false,
  };
}

export const useCodeForgeStore = create<CodeForgeState>((set, get) => ({
  activeUserId: null,
  theme: "dark",
  solvedProblems: {},
  attemptsBySlug: {},
  activityDays: {},
  submissions: [],
  userCodeDrafts: {},
  testHistory: [],
  hintUsage: {},
  settings: { updatedAt: new Date(0).toISOString() },

  syncStatus: "idle",
  lastSyncedAt: null,
  remoteVersion: 0,
  mutationVersion: 0,

  isHydrated: false,
  isTimedTestActive: false,
  setTimedTestActive: (active) => set({ isTimedTestActive: active }),
  isEditorFullscreen: false,
  setEditorFullscreen: (fullscreen) => set({ isEditorFullscreen: fullscreen }),
  activeEditorContext: null,
  setActiveEditorContext: (ctx) => set({ activeEditorContext: ctx }),

  setSyncMeta: (meta) =>
    set((prev) => ({
      syncStatus: meta.syncStatus !== undefined ? meta.syncStatus : prev.syncStatus,
      lastSyncedAt: meta.lastSyncedAt !== undefined ? meta.lastSyncedAt : prev.lastSyncedAt,
      remoteVersion: meta.remoteVersion !== undefined ? meta.remoteVersion : prev.remoteVersion,
    })),

  setHydrated: () => {
    if (get().isHydrated) return;
    if (typeof window !== "undefined") {
      try {
        const activeUid = get().activeUserId;
        const loaded = localProgressStore.load(activeUid);
        const themeStored = localStorage.getItem("codeforge_theme");
        const detectedTheme: "dark" | "light" = themeStored === "light" ? "light" : "dark";
        const hintUsage = collectLocalHintUsage(loaded.hintUsage);

        set({
          theme: detectedTheme,
          solvedProblems: loaded.solvedProblems || {},
          attemptsBySlug: loaded.attemptsBySlug || {},
          activityDays: loaded.activityDays || {},
          submissions: loaded.submissions || [],
          userCodeDrafts: scrubLegacyDraftMap(loaded.userCodeDrafts),
          testHistory: loaded.testHistory || [],
          hintUsage,
          settings: {
            theme: loaded.settings?.theme || detectedTheme,
            preferredLanguage: loaded.settings?.preferredLanguage,
            effectsLevel: loaded.settings?.effectsLevel,
            updatedAt: loaded.settings?.updatedAt || new Date(0).toISOString(),
          },
          isHydrated: true,
        });
        return;
      } catch (e) {
        console.warn("Failed hydrating store from localStorage:", e);
      }
    }
    set({ isHydrated: true });
  },

  switchUserStore: (userId) => {
    const loaded = localProgressStore.load(userId);
    const hintUsage = collectLocalHintUsage(loaded.hintUsage);
    set({
      activeUserId: userId,
      solvedProblems: loaded.solvedProblems || {},
      attemptsBySlug: loaded.attemptsBySlug || {},
      activityDays: loaded.activityDays || {},
      submissions: loaded.submissions || [],
      userCodeDrafts: scrubLegacyDraftMap(loaded.userCodeDrafts),
      testHistory: loaded.testHistory || [],
      hintUsage,
      settings: loaded.settings || { updatedAt: new Date(0).toISOString() },
      syncStatus: userId ? "idle" : "idle",
      remoteVersion: 0,
      lastSyncedAt: null,
      isHydrated: true,
    });
  },

  applyMergedProgress: (merged, remoteVersion, syncedAt) => {
    const prev = get();
    // Keep existing local code strings for matching submission IDs if present
    const localCodeById = new Map<string, string>();
    prev.submissions.forEach((s) => {
      if (s.id && s.code) localCodeById.set(s.id, s.code);
    });

    const mergedSubmissions: SubmissionRecord[] = (merged.submissions || []).map((s) => ({
      ...s,
      code: localCodeById.get(s.id) || "",
    }));

    const nextTheme = merged.settings?.theme || prev.theme;
    if (merged.settings?.theme && typeof document !== "undefined") {
      if (merged.settings.theme === "light") {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      } else {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
      }
      try {
        localStorage.setItem("codeforge_theme", merged.settings.theme);
      } catch {}
    }

    const nextState: Partial<CodeForgeState> = {
      theme: nextTheme,
      solvedProblems: merged.solvedProblems || {},
      attemptsBySlug: merged.attemptsBySlug || {},
      activityDays: merged.activityDays || {},
      submissions: mergedSubmissions,
      testHistory: merged.testHistory || [],
      hintUsage: merged.hintUsage || {},
      settings: merged.settings || prev.settings,
      remoteVersion,
      ...(syncedAt !== undefined ? { lastSyncedAt: syncedAt } : {}),
    };

    set(nextState);
    persistState({ ...prev, ...nextState } as CodeForgeState);
  },

  toggleTheme: () => {
    const nextTheme = get().theme === "dark" ? "light" : "dark";
    get().setTheme(nextTheme);
  },

  setTheme: (theme) => {
    if (typeof document !== "undefined") {
      if (theme === "light") {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      } else {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
      }
    }
    const nextSettings: Partial<SyncedSettings> = {
      ...get().settings,
      theme,
      updatedAt: new Date().toISOString(),
    };
    set((prev) => ({
      theme,
      settings: nextSettings,
      mutationVersion: prev.mutationVersion + 1,
    }));
    try {
      localStorage.setItem("codeforge_theme", theme);
    } catch {}
    persistState(get());
  },

  updatePreferredLanguage: (language) => {
    const nextSettings: Partial<SyncedSettings> = {
      ...get().settings,
      preferredLanguage: language,
      updatedAt: new Date().toISOString(),
    };
    set((prev) => ({
      settings: nextSettings,
      mutationVersion: prev.mutationVersion + 1,
    }));
    persistState(get());
  },

  markProblemSolved: (slug, problemTitle, language, runtime, code) => {
    const now = new Date().toISOString();
    const dayKey = now.slice(0, 10);
    const prev = get();
    const existing = prev.solvedProblems;
    const nextAttempts = (prev.attemptsBySlug[slug] || existing[slug]?.attempts || 0) + 1;
    const firstSolvedAt = existing[slug]?.firstSolvedAt || existing[slug]?.solvedAt || now;

    const updatedSolved: Record<string, SolvedProblemRecord> = {
      ...existing,
      [slug]: {
        slug,
        solvedAt: firstSolvedAt,
        firstSolvedAt,
        language,
        runtime,
        attempts: nextAttempts,
      },
    };

    const updatedAttempts = {
      ...prev.attemptsBySlug,
      [slug]: nextAttempts,
    };

    const updatedActivityDays = {
      ...prev.activityDays,
      [dayKey]: (prev.activityDays[dayKey] || 0) + 1,
    };

    const newSubmission: SubmissionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      problemSlug: slug,
      problemTitle,
      language,
      status: "passed",
      runtime,
      timestamp: now,
      code,
    };

    const updatedSubmissions = [newSubmission, ...prev.submissions].slice(0, 100);
    const updatedHints = collectLocalHintUsage(prev.hintUsage);

    set({
      solvedProblems: updatedSolved,
      attemptsBySlug: updatedAttempts,
      activityDays: updatedActivityDays,
      submissions: updatedSubmissions,
      hintUsage: updatedHints,
      mutationVersion: prev.mutationVersion + 1,
    });

    persistState(get());
  },

  recordSubmission: (problemSlug, problemTitle, language, status, runtime, code) => {
    const now = new Date().toISOString();
    const dayKey = now.slice(0, 10);
    const prev = get();

    const newSubmission: SubmissionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      problemSlug,
      problemTitle,
      language,
      status,
      runtime,
      timestamp: now,
      code,
    };

    const updatedSubmissions = [newSubmission, ...prev.submissions].slice(0, 100);
    const updatedAttempts = {
      ...prev.attemptsBySlug,
      [problemSlug]: (prev.attemptsBySlug[problemSlug] || 0) + 1,
    };
    const updatedActivityDays = {
      ...prev.activityDays,
      [dayKey]: (prev.activityDays[dayKey] || 0) + 1,
    };
    const updatedHints = collectLocalHintUsage(prev.hintUsage);

    set({
      submissions: updatedSubmissions,
      attemptsBySlug: updatedAttempts,
      activityDays: updatedActivityDays,
      hintUsage: updatedHints,
      mutationVersion: prev.mutationVersion + 1,
    });

    persistState(get());
  },

  saveCodeDraft: (slug, language, code, mode = "slot") => {
    const drafts = { ...get().userCodeDrafts };
    if (!drafts[slug]) drafts[slug] = {};
    drafts[slug][language] = code;

    set({ userCodeDrafts: drafts });
    persistState(get());
    try {
      localStorage.setItem(getDraftStorageKey(slug, language), code);
      const modeKey = getDraftModeStorageKey(slug, language);
      if (mode === "full") {
        localStorage.setItem(modeKey, "full");
      } else {
        localStorage.removeItem(modeKey);
      }
    } catch {}
  },

  addTestHistory: (record) => {
    const prev = get();
    const existing = prev.testHistory.filter((item) => item.id !== record.id);
    const updatedHistory = [record, ...existing].slice(0, 50);
    const dayKey = (record.date || new Date().toISOString()).slice(0, 10);
    const updatedActivityDays = {
      ...prev.activityDays,
      [dayKey]: (prev.activityDays[dayKey] || 0) + 1,
    };

    set({
      testHistory: updatedHistory,
      activityDays: updatedActivityDays,
      mutationVersion: prev.mutationVersion + 1,
    });
    persistState(get());
  },

  recordHintUsage: (slug, count) => {
    const prev = get();
    const nextVal = Math.max(prev.hintUsage[slug] || 0, count);
    if (nextVal === prev.hintUsage[slug]) return;
    set({
      hintUsage: { ...prev.hintUsage, [slug]: nextVal },
      mutationVersion: prev.mutationVersion + 1,
    });
    persistState(get());
  },

  exportData: () => {
    const s = get();
    const synced = toSyncedProgressPayload({
      solvedProblems: s.solvedProblems,
      attemptsBySlug: s.attemptsBySlug,
      activityDays: s.activityDays,
      submissions: s.submissions,
      testHistory: s.testHistory,
      hintUsage: collectLocalHintUsage(s.hintUsage),
      settings: s.settings,
    });
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...synced,
      // Keep local code drafts in manual local JSON export for user convenience
      userCodeDrafts: s.userCodeDrafts,
    };
    return JSON.stringify(data, null, 2);
  },

  importData: (jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed && typeof parsed === "object") {
        const synced = toSyncedProgressPayload(parsed);
        const prev = get();
        set({
          solvedProblems: synced.solvedProblems,
          attemptsBySlug: synced.attemptsBySlug,
          activityDays: synced.activityDays,
          submissions: parsed.submissions || synced.submissions,
          userCodeDrafts: parsed.userCodeDrafts || prev.userCodeDrafts || {},
          testHistory: synced.testHistory,
          hintUsage: synced.hintUsage,
          settings: synced.settings,
          mutationVersion: prev.mutationVersion + 1,
        });
        persistState(get());
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  resetAllData: () => {
    const prev = get();
    set({
      solvedProblems: {},
      attemptsBySlug: {},
      activityDays: {},
      submissions: [],
      userCodeDrafts: {},
      testHistory: [],
      hintUsage: {},
      settings: { updatedAt: new Date().toISOString() },
      mutationVersion: prev.mutationVersion + 1,
    });
    localProgressStore.clear(prev.activeUserId);
  },

  clearBrowserProgress: (userId) => {
    localProgressStore.clear(userId ?? get().activeUserId);
    localProgressStore.clear(null); // also clear guest progress if shared PC option requested
    if (typeof window !== "undefined") {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k &&
            (k.startsWith(DRAFT_KEY_PREFIX) ||
              k.startsWith(DRAFT_MODE_KEY_PREFIX) ||
              k.startsWith(LEGACY_V2_DRAFT_PREFIX) ||
              k.startsWith("codeforge_draft_") ||
              k.startsWith("codeforge_ai_hints_") ||
              k.startsWith("codeforge_scratchpad_") ||
              k.startsWith("codeforge_mock_test_") ||
              k.startsWith("codeforge_quiz_"))
          ) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {}
    }
    set({
      activeUserId: null,
      solvedProblems: {},
      attemptsBySlug: {},
      activityDays: {},
      submissions: [],
      userCodeDrafts: {},
      testHistory: [],
      hintUsage: {},
      settings: { updatedAt: new Date(0).toISOString() },
      remoteVersion: 0,
      lastSyncedAt: null,
      syncStatus: "idle",
    });
  },
}));
