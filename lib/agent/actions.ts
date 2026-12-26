import { getProblemBySlug, problems, premierProblems } from "@/data/problems";
import {
  ForgeAction,
  ForgePageTarget,
  ForgeProblemBrief,
  ForgeProgressSummary,
  ForgeStudyPlanDay,
} from "./types";

const ALLOWED_PAGES: Record<ForgePageTarget, string> = {
  problems: "Explore Problems",
  tests: "Open Test Lab",
  roadmap: "View Roadmap",
  dashboard: "Open Dashboard",
  about: "About CodeForge",
};

function toBrief(p: {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
}): ForgeProblemBrief {
  return {
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    tags: Array.isArray(p.tags) ? p.tags.slice(0, 3) : [],
  };
}

export function buildProblemSuggestions(options: {
  topic?: string;
  difficulty?: string;
  count?: number;
  solvedSlugs?: string[];
  requestedSlugs?: string[];
}): ForgeProblemBrief[] {
  const targetCount = Math.min(Math.max(Math.round(options.count || 3), 1), 5);
  const solvedSet = new Set(options.solvedSlugs || []);
  const topicQ = (options.topic || "").trim().toLowerCase();
  const diffQ =
    options.difficulty && ["Easy", "Medium", "Hard"].includes(options.difficulty)
      ? options.difficulty
      : null;

  const picked: ForgeProblemBrief[] = [];
  const used = new Set<string>();

  // 1. Verify any model-requested slugs directly against the real problem bank
  if (Array.isArray(options.requestedSlugs)) {
    for (const s of options.requestedSlugs) {
      if (typeof s !== "string" || used.has(s)) continue;
      const real = getProblemBySlug(s);
      if (real) {
        used.add(real.slug);
        picked.push(toBrief(real));
        if (picked.length >= targetCount) return picked;
      }
    }
  }

  // Prefer premier curated problems first, then full problem bank
  const orderedPool = [
    ...premierProblems,
    ...problems.filter((p) => !premierProblems.some((pp) => pp.slug === p.slug)),
  ];

  const matchesTopic = (p: (typeof orderedPool)[number]) =>
    !topicQ ||
    p.tags.some((t) => t.toLowerCase().includes(topicQ)) ||
    p.title.toLowerCase().includes(topicQ);

  const matchesDiff = (p: (typeof orderedPool)[number]) => !diffQ || p.difficulty === diffQ;

  // 2. Unsolved matching topic & difficulty
  for (const p of orderedPool) {
    if (used.has(p.slug) || solvedSet.has(p.slug)) continue;
    if (matchesTopic(p) && matchesDiff(p)) {
      used.add(p.slug);
      picked.push(toBrief(p));
      if (picked.length >= targetCount) return picked;
    }
  }

  // 3. Relax solved filter or topic if pool was tight
  for (const p of orderedPool) {
    if (used.has(p.slug)) continue;
    if (matchesTopic(p) && matchesDiff(p)) {
      used.add(p.slug);
      picked.push(toBrief(p));
      if (picked.length >= targetCount) return picked;
    }
  }

  // 4. Final fallback from unsolved premier/bank problems matching difficulty
  for (const p of orderedPool) {
    if (used.has(p.slug)) continue;
    if (matchesDiff(p)) {
      used.add(p.slug);
      picked.push(toBrief(p));
      if (picked.length >= targetCount) return picked;
    }
  }

  return picked;
}

const DEFAULT_STUDY_TRACKS = [
  { topic: "Arrays", label: "Arrays & Fundamentals", difficulty: "Easy" as const },
  { topic: "Hashing", label: "Hashing & Lookups", difficulty: "Easy" as const },
  { topic: "Strings", label: "Strings & Manipulation", difficulty: "Easy" as const },
  { topic: "Two Pointers", label: "Two Pointers", difficulty: "Medium" as const },
  { topic: "Sliding Window", label: "Sliding Window", difficulty: "Medium" as const },
  { topic: "Stack", label: "Stacks & Delimiters", difficulty: "Easy" as const },
  { topic: "Binary Search", label: "Binary Search", difficulty: "Medium" as const },
  { topic: "Linked List", label: "Linked Structures", difficulty: "Easy" as const },
  { topic: "Dynamic Programming", label: "DP Foundations", difficulty: "Medium" as const },
  { topic: "Greedy", label: "Greedy Decisions", difficulty: "Medium" as const },
];

export function buildRealStudyPlan(options: {
  days?: number;
  focusTopics?: string[];
  solvedSlugs?: string[];
}): { days: number; focusTopics: string[]; plan: ForgeStudyPlanDay[] } {
  const days = Math.min(Math.max(Math.round(options.days || 7), 3), 14);
  const focus = Array.isArray(options.focusTopics)
    ? options.focusTopics
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim().slice(0, 32))
        .slice(0, 5)
    : [];

  const usedGlobal = new Set<string>(options.solvedSlugs || []);
  const plan: ForgeStudyPlanDay[] = [];

  for (let d = 1; d <= days; d++) {
    const customTopic = focus.length > 0 ? focus[(d - 1) % focus.length] : undefined;
    const track = DEFAULT_STUDY_TRACKS[(d - 1) % DEFAULT_STUDY_TRACKS.length];
    const topic = customTopic || track.topic;

    // On final review day (multiples of 7), mix slightly harder/review picks
    const diff = d === days ? "Mixed" : d <= 2 ? "Easy" : track.difficulty;
    const chosen = buildProblemSuggestions({
      topic,
      difficulty: diff,
      count: 2,
      solvedSlugs: Array.from(usedGlobal),
    });
    for (const p of chosen) usedGlobal.add(p.slug);

    plan.push({
      day: d,
      title: customTopic ? `${customTopic} Practice` : track.label,
      problems: chosen,
    });
  }

  return {
    days,
    focusTopics: focus.length > 0 ? focus : ["Arrays", "Two Pointers", "Binary Search", "Dynamic Programming"],
    plan,
  };
}

export function buildProgressSummaryAction(
  progress?: ForgeProgressSummary
): Extract<ForgeAction, { type: "summarize_progress" }> {
  const byDifficulty = progress?.byDifficulty || { Easy: 0, Medium: 0, Hard: 0 };
  const topTopics = Array.isArray(progress?.topTopics) ? progress.topTopics : [];
  const coreTopics = ["Arrays", "Strings", "Hashing", "Two Pointers", "Binary Search", "Stack", "Dynamic Programming"];
  const practicedSet = new Set(topTopics.map((t) => t.topic.toLowerCase()));
  const weakTopics = coreTopics.filter((t) => !practicedSet.has(t.toLowerCase())).slice(0, 4);
  const strongTopics = topTopics.slice(0, 3).map((t) => t.topic);

  return {
    type: "summarize_progress",
    totalSolved: progress?.totalSolved || 0,
    byDifficulty,
    streak: progress?.streak || 0,
    weakTopics: weakTopics.length > 0 ? weakTopics : ["Dynamic Programming", "Trees"],
    strongTopics,
  };
}

/**
 * Strictly validates every action returned by the AI model against the allow-list
 * and hydrates verified entities directly from the CodeForge problem bank.
 * Any unrecognized action or non-existent problem slug is dropped.
 */
export function sanitizeAndResolveActions(
  rawActions: unknown,
  progress?: ForgeProgressSummary
): ForgeAction[] {
  if (!Array.isArray(rawActions)) return [];
  const out: ForgeAction[] = [];

  for (const item of rawActions.slice(0, 8)) {
    if (out.length >= 4) break;
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, any>;
    const type = typeof raw.type === "string" ? raw.type.trim() : "";

    if (type === "open_problem") {
      const slug = typeof raw.slug === "string" ? raw.slug.trim() : "";
      const prob = slug ? getProblemBySlug(slug) : undefined;
      if (prob) {
        out.push({
          type: "open_problem",
          slug: prob.slug,
          title: prob.title,
          difficulty: prob.difficulty,
        });
      }
      continue;
    }

    if (type === "open_page") {
      const page = (typeof raw.page === "string" ? raw.page.trim().toLowerCase() : "") as ForgePageTarget;
      if (page in ALLOWED_PAGES) {
        out.push({
          type: "open_page",
          page,
          label: ALLOWED_PAGES[page],
        });
      }
      continue;
    }

    if (type === "suggest_problems") {
      const topic = typeof raw.topic === "string" ? raw.topic.trim().slice(0, 40) : undefined;
      const diffRaw = typeof raw.difficulty === "string" ? raw.difficulty.trim() : undefined;
      const difficulty =
        diffRaw === "Easy" || diffRaw === "Medium" || diffRaw === "Hard" || diffRaw === "Mixed"
          ? diffRaw
          : undefined;
      const count = typeof raw.count === "number" ? Math.min(Math.max(Math.round(raw.count), 1), 5) : 3;
      const requestedSlugs = Array.isArray(raw.slugs) ? raw.slugs : undefined;
      const list = buildProblemSuggestions({
        topic,
        difficulty,
        count,
        solvedSlugs: progress?.solvedSlugs,
        requestedSlugs,
      });
      if (list.length > 0) {
        out.push({
          type: "suggest_problems",
          topic,
          difficulty,
          count: list.length,
          problems: list,
        });
      }
      continue;
    }

    if (type === "make_study_plan") {
      const days = typeof raw.days === "number" ? raw.days : 7;
      const focusTopics = Array.isArray(raw.focusTopics) ? raw.focusTopics : undefined;
      const built = buildRealStudyPlan({
        days,
        focusTopics,
        solvedSlugs: progress?.solvedSlugs,
      });
      out.push({
        type: "make_study_plan",
        ...built,
      });
      continue;
    }

    if (type === "summarize_progress") {
      out.push(buildProgressSummaryAction(progress));
    }
  }

  return out;
}
