export type ForgeLanguage = "hinglish" | "english";

export type ForgePageTarget = "problems" | "tests" | "roadmap" | "dashboard" | "about";

export interface ForgeProblemBrief {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
}

export interface ForgeStudyPlanDay {
  day: number;
  title: string;
  problems: ForgeProblemBrief[];
}

export type ForgeAction =
  | {
      type: "suggest_problems";
      topic?: string;
      difficulty?: "Easy" | "Medium" | "Hard" | "Mixed";
      count?: number;
      problems: ForgeProblemBrief[];
    }
  | {
      type: "open_problem";
      slug: string;
      title: string;
      difficulty: "Easy" | "Medium" | "Hard";
    }
  | {
      type: "open_page";
      page: ForgePageTarget;
      label: string;
    }
  | {
      type: "make_study_plan";
      days: number;
      focusTopics: string[];
      plan: ForgeStudyPlanDay[];
    }
  | {
      type: "summarize_progress";
      totalSolved: number;
      byDifficulty: { Easy: number; Medium: number; Hard: number };
      streak: number;
      weakTopics: string[];
      strongTopics: string[];
    };

export interface ForgeProgressSummary {
  totalSolved: number;
  byDifficulty: { Easy: number; Medium: number; Hard: number };
  topTopics: Array<{ topic: string; count: number }>;
  solvedSlugs: string[];
  streak: number;
}

export interface ForgeContextPayload {
  pathname: string;
  problemSlug?: string;
  selectedLanguage?: string;
  progressSummary?: ForgeProgressSummary;
  includeCode: boolean;
  code?: string;
}

export interface ForgeChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: ForgeAction[];
  source?: "ai" | "faq" | "cache" | "guard";
  isFallback?: boolean;
  createdAt: number;
}

export interface ForgeApiRequest {
  message: string;
  language: ForgeLanguage;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  context: ForgeContextPayload;
}

export interface ForgeApiResponse {
  reply: string;
  actions: ForgeAction[];
  source: "ai" | "faq" | "cache" | "guard";
  isFallback?: boolean;
  rateLimited?: boolean;
}
