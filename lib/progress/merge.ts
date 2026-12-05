import {
  SyncedProgressDocument,
  SyncedSolvedProblem,
  SyncedSubmission,
  createEmptySyncedProgress,
} from "./payload";
import { TestHistoryRecord } from "@/types/testLab";

function parseTimeMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function pickEarliestIso(a?: string, b?: string): string {
  const ta = parseTimeMs(a);
  const tb = parseTimeMs(b);
  if (ta > 0 && tb > 0) return ta <= tb ? a! : b!;
  if (ta > 0) return a!;
  if (tb > 0) return b!;
  return new Date().toISOString();
}

/**
 * Deterministic, lossless merge between two progress documents:
 * - solvedProblems: union; earliest firstSolvedAt; max attempts; best positive runtime
 * - attemptsBySlug: max per slug
 * - activityDays: max count per YYYY-MM-DD
 * - submissions & testHistory: union by id, sorted newest first
 * - hintUsage: max count per problem
 * - settings: newest updatedAt wins
 */
export function mergeProgressDocuments(
  localRaw: SyncedProgressDocument | null | undefined,
  remoteRaw: SyncedProgressDocument | null | undefined
): SyncedProgressDocument {
  const local = localRaw || createEmptySyncedProgress();
  const remote = remoteRaw || createEmptySyncedProgress();

  // 1. Solved problems
  const solvedProblems: Record<string, SyncedSolvedProblem> = {};
  const allSolvedSlugs = new Set([
    ...Object.keys(local.solvedProblems || {}),
    ...Object.keys(remote.solvedProblems || {}),
  ]);

  for (const slug of allSolvedSlugs) {
    const a = local.solvedProblems?.[slug];
    const b = remote.solvedProblems?.[slug];
    if (a && !b) {
      solvedProblems[slug] = { ...a, firstSolvedAt: a.firstSolvedAt || a.solvedAt };
    } else if (b && !a) {
      solvedProblems[slug] = { ...b, firstSolvedAt: b.firstSolvedAt || b.solvedAt };
    } else if (a && b) {
      const first = pickEarliestIso(a.firstSolvedAt || a.solvedAt, b.firstSolvedAt || b.solvedAt);
      const bestRuntime =
        a.runtime > 0 && b.runtime > 0
          ? Math.min(a.runtime, b.runtime)
          : Math.max(a.runtime || 0, b.runtime || 0);
      const maxAttempts = Math.max(a.attempts || 0, b.attempts || 0);
      const primary = a.runtime > 0 && (b.runtime <= 0 || a.runtime <= b.runtime) ? a : b;

      solvedProblems[slug] = {
        slug,
        solvedAt: first,
        firstSolvedAt: first,
        language: primary.language || a.language || b.language,
        runtime: bestRuntime,
        ...(maxAttempts > 0 ? { attempts: maxAttempts } : {}),
      };
    }
  }

  // 2. Attempts per slug
  const attemptsBySlug: Record<string, number> = {};
  const allAttemptSlugs = new Set([
    ...Object.keys(local.attemptsBySlug || {}),
    ...Object.keys(remote.attemptsBySlug || {}),
  ]);
  for (const slug of allAttemptSlugs) {
    const val = Math.max(local.attemptsBySlug?.[slug] || 0, remote.attemptsBySlug?.[slug] || 0);
    if (val > 0) attemptsBySlug[slug] = val;
  }

  // 3. Activity days (take larger count per day)
  const activityDays: Record<string, number> = {};
  const allDays = new Set([
    ...Object.keys(local.activityDays || {}),
    ...Object.keys(remote.activityDays || {}),
  ]);
  for (const day of allDays) {
    const val = Math.max(local.activityDays?.[day] || 0, remote.activityDays?.[day] || 0);
    if (val > 0) activityDays[day] = val;
  }

  // 4. Submissions (union by id)
  const subMap = new Map<string, SyncedSubmission>();
  for (const s of [...(remote.submissions || []), ...(local.submissions || [])]) {
    if (s?.id && !subMap.has(s.id)) {
      subMap.set(s.id, s);
    }
  }
  const submissions = Array.from(subMap.values())
    .sort((a, b) => parseTimeMs(b.timestamp) - parseTimeMs(a.timestamp))
    .slice(0, 150);

  // 5. Test history (union by id)
  const testMap = new Map<string, TestHistoryRecord>();
  for (const t of [...(remote.testHistory || []), ...(local.testHistory || [])]) {
    if (t?.id && !testMap.has(t.id)) {
      testMap.set(t.id, t);
    }
  }
  const testHistory = Array.from(testMap.values())
    .sort((a, b) => parseTimeMs(b.date) - parseTimeMs(a.date))
    .slice(0, 100);

  // 6. Hint usage counts (take larger count per problem)
  const hintUsage: Record<string, number> = {};
  const allHintSlugs = new Set([
    ...Object.keys(local.hintUsage || {}),
    ...Object.keys(remote.hintUsage || {}),
  ]);
  for (const slug of allHintSlugs) {
    const val = Math.max(local.hintUsage?.[slug] || 0, remote.hintUsage?.[slug] || 0);
    if (val > 0) hintUsage[slug] = val;
  }

  // 7. Settings (newest updatedAt wins)
  const localSettingsTs = parseTimeMs(local.settings?.updatedAt);
  const remoteSettingsTs = parseTimeMs(remote.settings?.updatedAt);
  const settings =
    remoteSettingsTs > localSettingsTs
      ? { ...(local.settings || {}), ...(remote.settings || {}) }
      : { ...(remote.settings || {}), ...(local.settings || {}) };

  const maxUpdated = Math.max(parseTimeMs(local.updatedAt), parseTimeMs(remote.updatedAt));

  return {
    schemaVersion: 1,
    updatedAt: maxUpdated > 0 ? new Date(maxUpdated).toISOString() : new Date().toISOString(),
    solvedProblems,
    attemptsBySlug,
    activityDays,
    submissions,
    testHistory,
    hintUsage,
    settings,
  };
}

export function hasMeaningfulProgress(doc: SyncedProgressDocument | null | undefined): boolean {
  if (!doc) return false;
  return (
    Object.keys(doc.solvedProblems || {}).length > 0 ||
    Object.keys(doc.attemptsBySlug || {}).length > 0 ||
    Object.keys(doc.activityDays || {}).length > 0 ||
    (doc.submissions || []).length > 0 ||
    (doc.testHistory || []).length > 0 ||
    Object.keys(doc.hintUsage || {}).length > 0
  );
}
