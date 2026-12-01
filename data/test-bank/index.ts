import { PresetGroupId, QuizLanguage, QuizQuestion, TestDifficulty } from "@/types/testLab";
import { APTITUDE_QUESTIONS } from "./aptitude";
import { CS_AND_VERBAL_QUESTIONS } from "./csAndVerbal";
import { OUTPUT_PREDICTION_QUESTIONS } from "./outputPrediction";

export const BUILTIN_TEST_BANK: QuizQuestion[] = [
  ...APTITUDE_QUESTIONS,
  ...CS_AND_VERBAL_QUESTIONS,
  ...OUTPUT_PREDICTION_QUESTIONS,
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface SelectFallbackOptions {
  presets?: PresetGroupId[];
  subtopics?: string[];
  difficulty?: TestDifficulty;
  count: number;
  language?: QuizLanguage;
  excludeIds?: string[];
}

export function selectFallbackQuestions({
  presets = [],
  subtopics = [],
  difficulty = "Mixed",
  count,
  language = "english",
  excludeIds = [],
}: SelectFallbackOptions): QuizQuestion[] {
  const excluded = new Set(excludeIds);
  const subtopicSet = new Set(subtopics.map((s) => s.toLowerCase().trim()));
  const presetSet = new Set(presets);

  const matchesTopic = (q: QuizQuestion) => {
    if (subtopicSet.size > 0 && subtopicSet.has(q.topic.toLowerCase())) {
      return true;
    }
    if (presetSet.size > 0 && presetSet.has(q.presetGroup as PresetGroupId)) {
      // If user chose specific subtopics within this preset, respect subtopics when matching that preset
      return subtopicSet.size === 0 || subtopics.some((s) => s.toLowerCase() === q.topic.toLowerCase());
    }
    return presetSet.size === 0 && subtopicSet.size === 0;
  };

  const matchesPresetOnly = (q: QuizQuestion) =>
    presetSet.size === 0 || presetSet.has(q.presetGroup as PresetGroupId);

  const matchesDifficulty = (q: QuizQuestion) =>
    difficulty === "Mixed" || q.difficulty === difficulty;

  const basePool = BUILTIN_TEST_BANK.filter((q) => !excluded.has(q.id));

  // Tier 1: Exact subtopic/preset + difficulty
  const tier1 = shuffleArray(basePool.filter((q) => matchesTopic(q) && matchesDifficulty(q)));

  // Tier 2: Matching subtopic/preset (any difficulty)
  const tier1Ids = new Set(tier1.map((q) => q.id));
  const tier2 = shuffleArray(
    basePool.filter((q) => !tier1Ids.has(q.id) && matchesTopic(q))
  );

  // Tier 3: Matching broad preset group + difficulty
  const tier2Ids = new Set([...tier1Ids, ...tier2.map((q) => q.id)]);
  const tier3 = shuffleArray(
    basePool.filter((q) => !tier2Ids.has(q.id) && matchesPresetOnly(q) && matchesDifficulty(q))
  );

  // Tier 4: Matching broad preset group (any difficulty)
  const tier3Ids = new Set([...tier2Ids, ...tier3.map((q) => q.id)]);
  const tier4 = shuffleArray(
    basePool.filter((q) => !tier3Ids.has(q.id) && matchesPresetOnly(q))
  );

  // Tier 5: General fallback across bank to guarantee exact count requested
  const tier4Ids = new Set([...tier3Ids, ...tier4.map((q) => q.id)]);
  const tier5 = shuffleArray(basePool.filter((q) => !tier4Ids.has(q.id)));

  const combined = [...tier1, ...tier2, ...tier3, ...tier4, ...tier5].slice(0, count);

  return combined.map((q, idx) => ({
    ...q,
    id: `${q.id}-${Date.now()}-${idx}`,
    explanation:
      language === "hinglish" && q.tip
        ? `${q.explanation} (Tip: ${q.tip})`
        : q.explanation,
  }));
}
