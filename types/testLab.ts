import { SupportedLanguage } from "@/types/problem";

export type TestMode = "mock" | "quiz";
export type TestDifficulty = "Easy" | "Medium" | "Hard" | "Mixed";
export type QuizLanguage = "english" | "hinglish";
export type QuizQuestionType = "mcq" | "output";

export type PresetGroupId =
  | "dsa"
  | "aptitude"
  | "verbal"
  | "cs"
  | "output";

export interface PresetGroupDefinition {
  id: PresetGroupId;
  label: string;
  description: string;
  subtopics: string[];
}

export const QUIZ_PRESET_GROUPS: PresetGroupDefinition[] = [
  {
    id: "dsa",
    label: "DSA",
    description: "Data Structures, Algorithms & Complexity",
    subtopics: [
      "Arrays & Hashing",
      "Two Pointers & Sliding Window",
      "Trees & Graphs",
      "Dynamic Programming",
      "Stacks & Queues",
      "Complexity & Sorting",
    ],
  },
  {
    id: "aptitude",
    label: "Aptitude",
    description: "Quantitative & Logical Reasoning",
    subtopics: [
      "Percentages",
      "Ratio & Proportion",
      "Time & Work",
      "Speed & Distance",
      "Probability",
      "Number Series",
      "Logical Reasoning",
    ],
  },
  {
    id: "verbal",
    label: "Verbal",
    description: "Grammar, Sentence Correction & Vocabulary",
    subtopics: [
      "Grammar & Error Spotting",
      "Sentence Correction",
      "Vocabulary & Synonyms",
      "Logical Reading",
    ],
  },
  {
    id: "cs",
    label: "CS Fundamentals",
    description: "Core Computer Science Concepts",
    subtopics: [
      "OS",
      "DBMS",
      "Computer Networks",
      "OOP",
    ],
  },
  {
    id: "output",
    label: "Output Prediction",
    description: "Trace code execution across languages",
    subtopics: [
      "C",
      "C++",
      "Java",
      "Python",
      "JavaScript",
    ],
  },
];

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  topic: string;
  presetGroup: PresetGroupId | string;
  language?: "c" | "cpp" | "java" | "python" | "javascript";
  difficulty: "Easy" | "Medium" | "Hard";
  question: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  tip?: string;
  workingSteps?: string;
  aiVerified?: "yes" | "no" | "browser-verified" | "math-verified" | "bank";
  source: "ai" | "bank";
}

export interface QuizConfig {
  presets: PresetGroupId[];
  subtopics: string[];
  customTopic: string;
  difficulty: TestDifficulty;
  count: number;
  timeMinutes: number;
  language: QuizLanguage;
  negativeMarking: boolean;
  preferOfflineBank?: boolean;
}

export interface QuizSession {
  id: string;
  status: "active" | "completed";
  config: QuizConfig;
  questions: QuizQuestion[];
  sourceInfo: {
    source: "ai" | "bank" | "hybrid";
    fallbackReason?: string;
    isCached?: boolean;
  };
  answers: Record<string, number | null>;
  markedForReview: Record<string, boolean>;
  timeSpentByQuestion: Record<string, number>;
  currentIndex: number;
  totalDurationSeconds: number;
  endsAt: number;
  lastTickAt: number;
  startedAt: string;
  completedAt?: string;
}

export interface MockProblemAttempt {
  status: "unattempted" | "accepted" | "wrong" | "tle" | "error";
  attempts: number;
  lastRuntimeMs?: number;
  passedCount?: number;
  totalCount?: number;
}

export interface MockTestSession {
  id: string;
  status: "active" | "completed";
  topics: string[];
  difficulty: TestDifficulty;
  language: SupportedLanguage;
  problemSlugs: string[];
  activeSlug: string;
  totalDurationSeconds: number;
  startedAt: number;
  endsAt: number;
  lastTickAt: number;
  timeSpentBySlug: Record<string, number>;
  attemptsBySlug: Record<string, MockProblemAttempt>;
  completedAt?: string;
}

export interface TestHistoryRecord {
  id: string;
  mode: TestMode;
  title: string;
  topics: string[];
  difficulty: string;
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  negativeMarking?: boolean;
  source?: "ai" | "bank" | "hybrid" | "problem-bank";
  date: string;
}
