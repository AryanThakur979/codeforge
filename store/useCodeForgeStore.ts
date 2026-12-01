"use client";

import { create } from "zustand";

import { SupportedLanguage } from "@/types/problem";
import { TestHistoryRecord } from "@/types/testLab";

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
  language: string;
  runtime: number;
}

interface CodeForgeState {
  theme: "dark" | "light";
  toggleTheme: () => void;
  setTheme: (theme: "dark" | "light") => void;

  solvedProblems: Record<string, SolvedProblemRecord>;
  submissions: SubmissionRecord[];
  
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

  userCodeDrafts: Record<string, Record<string, string>>; // [slug][language] -> code
  saveCodeDraft: (slug: string, language: string, code: string) => void;

  testHistory: TestHistoryRecord[];
  addTestHistory: (record: TestHistoryRecord) => void;

  isHydrated: boolean;
  setHydrated: () => void;

  exportData: () => string;
  importData: (jsonData: string) => boolean;
  resetAllData: () => void;
}

export const STORAGE_KEY = "codeforge_user_data_v1";

/**
 * Returns the saved code draft for a problem and language.
 * Returns empty string ("") if the user explicitly cleared the editor.
 * Returns null ONLY when no draft exists (meaning starter template should be loaded).
 */
export function getSavedDraft(
  slug: string,
  language: string,
  storeDrafts?: Record<string, Record<string, string>>
): string | null {
  // 1. Check in-memory Zustand store drafts first
  if (storeDrafts?.[slug] && typeof storeDrafts[slug][language] === "string") {
    return storeDrafts[slug][language];
  }

  // 2. Check localStorage in browser
  if (typeof window !== "undefined") {
    try {
      // Direct per-problem, per-language draft key
      const direct = localStorage.getItem(`codeforge_draft_${slug}_${language}`);
      if (typeof direct === "string") {
        return direct;
      }

      // Main storage bundle
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.userCodeDrafts?.[slug] &&
          typeof parsed.userCodeDrafts[slug][language] === "string"
        ) {
          return parsed.userCodeDrafts[slug][language];
        }
      }
    } catch {}
  }

  return null;
}

export const useCodeForgeStore = create<CodeForgeState>((set, get) => ({
  theme: "dark",
  solvedProblems: {},
  submissions: [],
  userCodeDrafts: {},
  testHistory: [],
  isHydrated: false,

  setHydrated: () => {
    if (get().isHydrated) return;
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            set({
              solvedProblems: parsed.solvedProblems || {},
              submissions: parsed.submissions || [],
              userCodeDrafts: parsed.userCodeDrafts || {},
              testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory : [],
              isHydrated: true,
            });
            return;
          }
        }
      } catch (e) {
        console.warn("Failed hydrating store from localStorage:", e);
      }
    }
    set({ isHydrated: true });
  },

  toggleTheme: () => {
    const nextTheme = get().theme === "dark" ? "light" : "dark";
    if (typeof document !== "undefined") {
      if (nextTheme === "light") {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      } else {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
      }
    }
    set({ theme: nextTheme });
    try {
      localStorage.setItem("codeforge_theme", nextTheme);
    } catch {}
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
    set({ theme });
    try {
      localStorage.setItem("codeforge_theme", theme);
    } catch {}
  },

  markProblemSolved: (slug, problemTitle, language, runtime, code) => {
    const now = new Date().toISOString();
    const existing = get().solvedProblems;
    const updatedSolved = {
      ...existing,
      [slug]: {
        slug,
        solvedAt: existing[slug]?.solvedAt || now,
        language,
        runtime,
      },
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

    const updatedSubmissions = [newSubmission, ...get().submissions].slice(0, 100);

    set({
      solvedProblems: updatedSolved,
      submissions: updatedSubmissions,
    });

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedProblems: updatedSolved,
          submissions: updatedSubmissions,
          userCodeDrafts: get().userCodeDrafts,
          testHistory: get().testHistory,
        })
      );
    } catch (e) {
      console.warn("Failed to persist solved problem:", e);
    }
  },

  recordSubmission: (problemSlug, problemTitle, language, status, runtime, code) => {
    const now = new Date().toISOString();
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

    const updatedSubmissions = [newSubmission, ...get().submissions].slice(0, 100);
    set({ submissions: updatedSubmissions });

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedProblems: get().solvedProblems,
          submissions: updatedSubmissions,
          userCodeDrafts: get().userCodeDrafts,
          testHistory: get().testHistory,
        })
      );
    } catch {}
  },

  saveCodeDraft: (slug, language, code) => {
    const drafts = { ...get().userCodeDrafts };
    if (!drafts[slug]) drafts[slug] = {};
    drafts[slug][language] = code;

    set({ userCodeDrafts: drafts });
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedProblems: get().solvedProblems,
          submissions: get().submissions,
          userCodeDrafts: drafts,
          testHistory: get().testHistory,
        })
      );
      // Also persist direct per-problem, per-language key for instant recovery
      localStorage.setItem(`codeforge_draft_${slug}_${language}`, code);
    } catch {}
  },

  addTestHistory: (record) => {
    const existing = get().testHistory.filter((item) => item.id !== record.id);
    const updatedHistory = [record, ...existing].slice(0, 50);
    set({ testHistory: updatedHistory });
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedProblems: get().solvedProblems,
          submissions: get().submissions,
          userCodeDrafts: get().userCodeDrafts,
          testHistory: updatedHistory,
        })
      );
    } catch {}
  },

  exportData: () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      solvedProblems: get().solvedProblems,
      submissions: get().submissions,
      userCodeDrafts: get().userCodeDrafts,
      testHistory: get().testHistory,
    };
    return JSON.stringify(data, null, 2);
  },

  importData: (jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed && typeof parsed === "object") {
        set({
          solvedProblems: parsed.solvedProblems || {},
          submissions: parsed.submissions || [],
          userCodeDrafts: parsed.userCodeDrafts || {},
          testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory : [],
        });
        try {
          localStorage.setItem(STORAGE_KEY, jsonData);
        } catch {}
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  resetAllData: () => {
    set({
      solvedProblems: {},
      submissions: [],
      userCodeDrafts: {},
      testHistory: [],
    });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  },
}));
