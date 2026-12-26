import { problems } from "@/data/problems";
import { ForgeProgressSummary } from "./types";

const problemMetaMap = new Map(
  problems.map((p) => [p.slug, { difficulty: p.difficulty, tags: p.tags }])
);

/**
 * Computes a compact, privacy-safe summary of student progress for Forge.
 * Excludes code drafts, scratchpad drawings, and personal PII.
 */
export function buildCompactProgressSummary(params: {
  solvedProblems: Record<string, unknown>;
  submissions: Array<{ timestamp?: string }>;
  activityDays?: Record<string, number>;
}): ForgeProgressSummary {
  const { solvedProblems, submissions, activityDays } = params;
  const solvedSlugs = Object.keys(solvedProblems || {}).filter((slug) => {
    const val = solvedProblems[slug];
    if (typeof val === "boolean") return val;
    if (typeof val === "object" && val !== null) {
      return (val as { solved?: boolean }).solved !== false;
    }
    return Boolean(val);
  });

  const byDifficulty = { Easy: 0, Medium: 0, Hard: 0 };
  const topicCounts = new Map<string, number>();

  for (const slug of solvedSlugs) {
    const meta = problemMetaMap.get(slug);
    if (!meta) continue;
    byDifficulty[meta.difficulty] += 1;
    for (const tag of meta.tags) {
      topicCounts.set(tag, (topicCounts.get(tag) || 0) + 1);
    }
  }

  const topTopics = Array.from(topicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic, count]) => ({ topic, count }));

  // Compute active consecutive day streak matching DashboardPage logic
  const days = new Set<string>();
  if (Array.isArray(submissions)) {
    for (const sub of submissions) {
      if (sub?.timestamp) days.add(sub.timestamp.slice(0, 10));
    }
  }
  if (activityDays) {
    for (const [day, count] of Object.entries(activityDays)) {
      if (count > 0) days.add(day);
    }
  }

  let streak = 0;
  if (days.size > 0) {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const checkDate = days.has(today) ? today : days.has(yesterday) ? yesterday : null;
    if (checkDate) {
      const target = new Date(checkDate);
      while (days.has(target.toISOString().slice(0, 10))) {
        streak += 1;
        target.setDate(target.getDate() - 1);
      }
    }
  }

  return {
    totalSolved: solvedSlugs.length,
    byDifficulty,
    topTopics,
    solvedSlugs: solvedSlugs.slice(0, 100),
    streak,
  };
}
