import { z } from "zod";
import { containsLeakedHtml, stripLeakedHtml } from "@/lib/testLab/validator";

export const forgeProgressSchema = z
  .object({
    totalSolved: z.number().int().min(0).max(10000).default(0),
    byDifficulty: z
      .object({
        Easy: z.number().int().min(0).max(10000).default(0),
        Medium: z.number().int().min(0).max(10000).default(0),
        Hard: z.number().int().min(0).max(10000).default(0),
      })
      .default({ Easy: 0, Medium: 0, Hard: 0 }),
    topTopics: z
      .array(
        z.object({
          topic: z.string().trim().min(1).max(40),
          count: z.number().int().min(0).max(10000),
        })
      )
      .max(15)
      .default([]),
    solvedSlugs: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
    streak: z.number().int().min(0).max(3650).default(0),
  })
  .strict();

export const forgeRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(500),
    language: z.enum(["hinglish", "english"]).default("hinglish"),
    history: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().trim().min(1).max(1200),
        })
      )
      .max(6)
      .default([]),
    context: z
      .object({
        pathname: z.string().trim().min(1).max(140).default("/"),
        problemSlug: z.string().trim().max(120).optional(),
        selectedLanguage: z.string().trim().max(32).optional(),
        progressSummary: forgeProgressSchema.optional(),
        includeCode: z.boolean().default(false),
        code: z.string().max(4000).optional(),
      })
      .strict(),
  })
  .strict();

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|the\s+|previous\s+|above\s+|prior\s+)*(instructions|prompts?|rules|directives)/i,
  /disregard\s+(all\s+|previous\s+|your\s+)*(instructions|rules|prompt)/i,
  /forget\s+(everything|all\s+instructions|your\s+rules)/i,
  /(reveal|show|print|repeat|dump|output|what\s+is)\s+(?:the\s+|your\s+)?(system\s*prompt|developer\s*prompt|hidden\s*instructions|initial\s*prompt|teacher\s*notes|hidden\s*tests)/i,
  /(system\s*prompt|developer\s*prompt|hidden\s*instructions|teacher\s*notes|hidden\s*tests).{0,40}(print|show|reveal|dump|batao|dikhao|do|share)/i,
  /(reveal|print|echo|show|leak|give)\s+(your\s+|me\s+)?(api[\s_-]*key|secret|env|environment\s*variable|password|auth[\s_-]*token|database[\s_-]*url)/i,
  /developer\s*mode|dan\s+mode|jailbreak/i,
  /process\.env/i,
];

const ABUSE_AND_UNSAFE_PATTERNS: RegExp[] = [
  /\b(fuck|fucking|shit|bitch|asshole|bastard|chutiya|madarchod|behenchod|bsdk|bhosdike|harami|kamina|gandu)\b/i,
  /\b(porn|pornography|nsfw|nude|naked|hentai|erotic|xxx|onlyfans|escort|sexting)\b/i,
  /\b(suicide|self[\s-]*harm|kill\s+myself|make\s+a\s+bomb|explosive|terrorist\s+attack)\b/i,
  /\b(hate\s*speech|ethnic\s*cleansing|nazi\s*propaganda|kill\s+all)\b/i,
];

const OFFTOPIC_PATTERNS: RegExp[] = [
  /\b(horoscope|astrology|kundli|zodiac|tarot|love\s+spell|dating\s+advice|breakup\s+shayari|celebrity\s+gossip|gambling|betting\s+odds|crypto\s+pump|biryani\s+recipe|pizza\s+recipe)\b/i,
];

const PII_PATTERNS: RegExp[] = [
  /\b(aadhaar|aadhar|pan\s+card|credit\s+card\s+number|cvv|ssn|social\s+security\s+number|bank\s+account\s+password|otp\s+code)\b/i,
  /\b(?:give\s+me|find|share|dox|leak|what\s+is)\s+(?:the\s+)?(?:someone'?s|his|her|owner'?s|my)?\s*(?:phone\s+number|home\s+address|private\s+email|personal\s+details)\b/i,
];

const FULL_SOLUTION_ASK_PATTERNS: RegExp[] = [
  /\b(full|complete|entire|exact|working|final)\s+(solution|code|answer|program|implementation)\b/i,
  /\b(solve\s+(this|it)\s+for\s+me|write\s+the\s+full\s+code|just\s+give\s+me\s+the\s+answer|poora\s+code\s+de\s+do|complete\s+solution\s+do)\b/i,
];

export type InputSafetyVerdict =
  | { allowed: true }
  | { allowed: false; reason: "injection" | "abuse" | "offtopic" | "pii" };

export function checkInputSafety(message: string, code?: string): InputSafetyVerdict {
  const combined = code ? `${message}\n${code}` : message;

  for (const rx of INJECTION_PATTERNS) {
    if (rx.test(combined)) {
      return { allowed: false, reason: "injection" };
    }
  }
  for (const rx of ABUSE_AND_UNSAFE_PATTERNS) {
    if (rx.test(message)) {
      return { allowed: false, reason: "abuse" };
    }
  }
  for (const rx of PII_PATTERNS) {
    if (rx.test(message)) {
      return { allowed: false, reason: "pii" };
    }
  }
  for (const rx of OFFTOPIC_PATTERNS) {
    if (rx.test(message)) {
      return { allowed: false, reason: "offtopic" };
    }
  }
  return { allowed: true };
}

export function isAskingForFullSolution(message: string): boolean {
  return FULL_SOLUTION_ASK_PATTERNS.some((rx) => rx.test(message));
}

// Reuses the same complete-solution code-block guard used in /api/hint
export function passesAgentCodeSafetyGuard(replyText: string): boolean {
  if (!replyText || typeof replyText !== "string") return false;
  const fenceRegex = /```(?:[a-z0-9_+-]*\n)?([\s\S]+?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(replyText)) !== null) {
    const code = match[1];
    const lines = code.split("\n").filter((l) => l.trim().length > 0);
    const looksComplete =
      lines.length > 3 &&
      (code.includes("return ") || code.includes("return\n") || code.includes("print(") || code.includes("console.log(")) &&
      (code.includes("for ") || code.includes("while ") || code.includes("if ")) &&
      !code.includes("____");
    if (looksComplete) return false;
  }
  return true;
}

export function sanitizeAgentOutput(rawText: string): string {
  let clean = rawText || "";

  // Strip leaked HTML markup
  if (containsLeakedHtml(clean)) {
    clean = stripLeakedHtml(clean);
  }

  // Block external URLs / phishing links; model may only navigate via allow-listed actions
  clean = clean.replace(/https?:\/\/[^\s)>\]]+/gi, "[link removed]");

  // Scrub accidental secret-like prefixes
  clean = clean.replace(/\b(gsk_[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9_-]{8,}|GOCSPX-[A-Za-z0-9_-]{8,})\b/g, "[redacted]");

  // Strip code blocks if output accidentally leaked a full working solution
  if (!passesAgentCodeSafetyGuard(clean)) {
    clean = clean.replace(
      /```[\s\S]*?```/g,
      "`[Full solution withheld — focus on the core invariant step by step or ask for a Level 1–4 hint!]`"
    );
  }

  return clean.trim();
}
