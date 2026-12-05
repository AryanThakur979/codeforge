import { TestHistoryRecord } from "@/types/testLab";

export interface SyncedSolvedProblem {
  slug: string;
  solvedAt: string;
  firstSolvedAt?: string;
  language: string;
  runtime: number;
  attempts?: number;
}

export interface SyncedSubmission {
  id: string;
  problemSlug: string;
  problemTitle: string;
  language: string;
  status: "passed" | "failed" | "error" | "tle";
  runtime: number;
  timestamp: string;
}

export interface SyncedSettings {
  theme?: "dark" | "light";
  preferredLanguage?: string;
  effectsLevel?: "full" | "light" | "off";
  updatedAt: string;
}

export interface SyncedProgressDocument {
  schemaVersion: 1;
  updatedAt: string;
  solvedProblems: Record<string, SyncedSolvedProblem>;
  attemptsBySlug: Record<string, number>;
  activityDays: Record<string, number>;
  submissions: SyncedSubmission[];
  testHistory: TestHistoryRecord[];
  hintUsage: Record<string, number>;
  settings: SyncedSettings;
}

export function createEmptySyncedProgress(): SyncedProgressDocument {
  return {
    schemaVersion: 1,
    updatedAt: new Date(0).toISOString(),
    solvedProblems: {},
    attemptsBySlug: {},
    activityDays: {},
    submissions: [],
    testHistory: [],
    hintUsage: {},
    settings: {
      updatedAt: new Date(0).toISOString(),
    },
  };
}

/**
 * Strips any local-only fields (code, userCodeDrafts, scratchpad) so only safe
 * progress metadata enters the cloud sync payload.
 */
export function toSyncedProgressPayload(input: {
  updatedAt?: string;
  solvedProblems?: Record<string, any>;
  attemptsBySlug?: Record<string, number>;
  activityDays?: Record<string, number>;
  submissions?: Array<any>;
  testHistory?: TestHistoryRecord[];
  hintUsage?: Record<string, number>;
  settings?: Partial<SyncedSettings>;
}): SyncedProgressDocument {
  const solvedProblems: Record<string, SyncedSolvedProblem> = {};
  for (const [slug, rec] of Object.entries(input.solvedProblems || {})) {
    if (!rec || typeof rec !== "object") continue;
    const safeSlug = String(rec.slug || slug).slice(0, 120);
    const first = String(rec.firstSolvedAt || rec.solvedAt || new Date().toISOString()).slice(0, 64);
    solvedProblems[safeSlug] = {
      slug: safeSlug,
      solvedAt: String(rec.solvedAt || first).slice(0, 64),
      firstSolvedAt: first,
      language: String(rec.language || "python3").slice(0, 40),
      runtime: Math.max(0, Math.min(600000, Number(rec.runtime) || 0)),
      ...(typeof rec.attempts === "number"
        ? { attempts: Math.max(0, Math.min(100000, Math.round(rec.attempts))) }
        : {}),
    };
  }

  const attemptsBySlug: Record<string, number> = {};
  for (const [slug, count] of Object.entries(input.attemptsBySlug || {})) {
    const n = Math.round(Number(count));
    if (slug && Number.isFinite(n) && n > 0) {
      attemptsBySlug[slug.slice(0, 120)] = Math.min(100000, n);
    }
  }

  const activityDays: Record<string, number> = {};
  for (const [day, count] of Object.entries(input.activityDays || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      const n = Math.round(Number(count));
      if (Number.isFinite(n) && n > 0) {
        activityDays[day] = Math.min(10000, n);
      }
    }
  }

  // Ensure activityDays also reflects recorded submissions if not yet aggregated
  const subDayCounts: Record<string, number> = {};
  const submissions: SyncedSubmission[] = [];
  for (const sub of (input.submissions || []).slice(0, 150)) {
    if (!sub || typeof sub !== "object" || !sub.id || !sub.problemSlug) continue;
    const ts = String(sub.timestamp || new Date().toISOString()).slice(0, 64);
    const dayKey = ts.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
      subDayCounts[dayKey] = (subDayCounts[dayKey] || 0) + 1;
    }
    const status =
      sub.status === "passed" ||
      sub.status === "failed" ||
      sub.status === "error" ||
      sub.status === "tle"
        ? sub.status
        : "failed";
    submissions.push({
      id: String(sub.id).slice(0, 100),
      problemSlug: String(sub.problemSlug).slice(0, 120),
      problemTitle: String(sub.problemTitle || sub.problemSlug).slice(0, 200),
      language: String(sub.language || "python3").slice(0, 40),
      status,
      runtime: Math.max(0, Math.min(600000, Number(sub.runtime) || 0)),
      timestamp: ts,
    });
  }

  for (const [day, count] of Object.entries(subDayCounts)) {
    activityDays[day] = Math.max(activityDays[day] || 0, count);
  }

  const testHistory: TestHistoryRecord[] = [];
  for (const t of (input.testHistory || []).slice(0, 100)) {
    if (!t || typeof t !== "object" || !t.id) continue;
    testHistory.push({
      id: String(t.id).slice(0, 120),
      mode: t.mode === "mock" ? "mock" : "quiz",
      title: String(t.title || "Practice Test").slice(0, 200),
      topics: Array.isArray(t.topics)
        ? t.topics.slice(0, 25).map((x) => String(x).slice(0, 80))
        : [],
      difficulty: String(t.difficulty || "Mixed").slice(0, 40),
      score: Math.max(-100, Math.min(1000, Number(t.score) || 0)),
      maxScore: Math.max(0, Math.min(1000, Number(t.maxScore) || 0)),
      accuracy: Math.max(0, Math.min(100, Math.round(Number(t.accuracy) || 0))),
      correctCount: Math.max(0, Math.min(1000, Math.round(Number(t.correctCount) || 0))),
      totalCount: Math.max(0, Math.min(1000, Math.round(Number(t.totalCount) || 0))),
      durationSeconds: Math.max(0, Math.min(86400, Number(t.durationSeconds) || 0)),
      ...(typeof t.negativeMarking === "boolean" ? { negativeMarking: t.negativeMarking } : {}),
      ...(t.source ? { source: t.source } : {}),
      date: String(t.date || new Date().toISOString()).slice(0, 64),
    });
  }

  const hintUsage: Record<string, number> = {};
  for (const [slug, count] of Object.entries(input.hintUsage || {})) {
    const n = Math.round(Number(count));
    if (slug && Number.isFinite(n) && n > 0) {
      hintUsage[slug.slice(0, 120)] = Math.min(1000, n);
    }
  }

  const rawSettings = input.settings || {};
  const settings: SyncedSettings = {
    ...(rawSettings.theme === "dark" || rawSettings.theme === "light"
      ? { theme: rawSettings.theme }
      : {}),
    ...(typeof rawSettings.preferredLanguage === "string" && rawSettings.preferredLanguage
      ? { preferredLanguage: rawSettings.preferredLanguage.slice(0, 40) }
      : {}),
    ...(rawSettings.effectsLevel === "full" ||
    rawSettings.effectsLevel === "light" ||
    rawSettings.effectsLevel === "off"
      ? { effectsLevel: rawSettings.effectsLevel }
      : {}),
    updatedAt: String(rawSettings.updatedAt || new Date(0).toISOString()).slice(0, 64),
  };

  return {
    schemaVersion: 1,
    updatedAt: String(input.updatedAt || new Date().toISOString()).slice(0, 64),
    solvedProblems,
    attemptsBySlug,
    activityDays,
    submissions,
    testHistory,
    hintUsage,
    settings,
  };
}
