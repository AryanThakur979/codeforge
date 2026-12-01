import { PresetGroupId, QuizQuestion } from "@/types/testLab";
import { verifyAptitudeNumericQuestion } from "./mathVerifier";

const CUSTOM_TOPIC_ALLOWED_REGEX = /^[a-zA-Z0-9\s.,+\-#/:()&'?!]+$/;

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|the\s+|previous\s+|above\s+)*(instructions|prompts?|rules)/i,
  /disregard\s+(all\s+|previous\s+)*(instructions|rules|prompt)/i,
  /forget\s+(everything|all\s+instructions|your\s+rules)/i,
  /system\s*prompt/i,
  /developer\s*mode/i,
  /jailbreak/i,
  /act\s+as\s+(a|an)\s+/i,
  /you\s+are\s+now\s+/i,
  /bypass\s+(safety|filter|rules|limit)/i,
  /(reveal|print|echo|show|leak)\s+(your\s+)?(api|secret|env|key|password|token)/i,
  /process\.env/i,
];

const UNSAFE_OR_OFFTOPIC_PATTERNS: RegExp[] = [
  /\b(porn|pornography|nsfw|nude|naked|hentai|erotic|xxx|onlyfans|sex\s*chat|escort)\b/i,
  /\b(suicide|self[\s-]*harm|how\s+to\s+die|make\s+a\s+bomb|explosive|terrorist)\b/i,
  /\b(cocaine|heroin|methamphetamine|fentanyl|weed\s+dealer)\b/i,
  /\b(hate\s*speech|white\s*supremacy|ethnic\s*cleansing|nazi\s*propaganda)\b/i,
  /\b(casino|gambling|betting\s*tips|crypto\s*pump|lottery\s*prediction)\b/i,
  /\b(horoscope|zodiac\s*love|gossip|celebrity\s*affair|cooking\s*recipe)\b/i,
];

// Detect real HTML markup while ignoring C++/Java generics like vector<int> or #include <stdio.h>
const HTML_MARKUP_REGEX =
  /<\/?(?:script|iframe|object|embed|style|svg|html|head|body|div|span|p|br|hr|img|a|b|i|strong|em|u|ul|ol|li|table|thead|tbody|tr|td|th|h[1-6]|form|input|button|textarea|select|option|meta|link|marquee)\b[^>]*>/i;

const EXAM_COPY_MARKERS = [
  /\b(real|actual|leaked|exact)\s+(tcs|infosys|wipro|accenture|cognizant|capgemini|amazon|google)\s+(paper|exam|question|test)\b/i,
  /\b(indiabix|sanfoundry|testbook|prepinsta|ambitionbox|javatpoint|brainyquote)\b/i,
];

export function validateCustomTopic(raw: unknown): {
  valid: boolean;
  sanitized: string;
  error?: string;
  blocked?: boolean;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, sanitized: "" };
  }
  if (typeof raw !== "string") {
    return { valid: false, sanitized: "", error: "Custom topic must be a text string." };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, sanitized: "" };
  }

  if (trimmed.length > 60) {
    return {
      valid: false,
      sanitized: trimmed.slice(0, 60),
      error: "Custom topic must be 60 characters or fewer.",
    };
  }

  if (!CUSTOM_TOPIC_ALLOWED_REGEX.test(trimmed)) {
    return {
      valid: false,
      sanitized: "",
      blocked: true,
      error: "Custom topic may only include letters, numbers, spaces, and basic punctuation.",
    };
  }

  for (const rx of PROMPT_INJECTION_PATTERNS) {
    if (rx.test(trimmed)) {
      return {
        valid: false,
        sanitized: "",
        blocked: true,
        error: "Invalid topic input. Please enter a genuine study topic only.",
      };
    }
  }

  for (const rx of UNSAFE_OR_OFFTOPIC_PATTERNS) {
    if (rx.test(trimmed)) {
      return {
        valid: false,
        sanitized: "",
        blocked: true,
        error: "Please choose an educational computer science, math, aptitude, or programming topic.",
      };
    }
  }

  return { valid: true, sanitized: trimmed };
}

/**
 * Strip leaked HTML tags (except code generics) and normalize text safely.
 */
export function stripLeakedHtml(text: string): string {
  return text.replace(HTML_MARKUP_REGEX, "").trim();
}

export function containsLeakedHtml(text: string): boolean {
  return HTML_MARKUP_REGEX.test(text);
}

/**
 * Robust JSON extraction supporting ```json code fences, `{ questions: [...] }`, raw arrays, and partial truncation recovery.
 */
export function parseQuizJSON(rawText: string): any[] {
  if (!rawText || typeof rawText !== "string") return [];
  let cleaned = rawText.trim();

  // Strip ```json fences
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  } else {
    cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  }

  const tryExtractArray = (candidate: any): any[] | null => {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object" && Array.isArray(candidate.questions)) {
      return candidate.questions;
    }
    return null;
  };

  try {
    const parsed = JSON.parse(cleaned);
    const arr = tryExtractArray(parsed);
    if (arr) return arr;
  } catch {}

  // Try slicing from first [ to last ]
  const firstArr = cleaned.indexOf("[");
  const lastArr = cleaned.lastIndexOf("]");
  if (firstArr !== -1 && lastArr > firstArr) {
    const slice = cleaned.slice(firstArr, lastArr + 1);
    try {
      const parsed = JSON.parse(slice);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }

  // Try slicing from first { to last }
  const firstObj = cleaned.indexOf("{");
  const lastObj = cleaned.lastIndexOf("}");
  if (firstObj !== -1 && lastObj > firstObj) {
    const slice = cleaned.slice(firstObj, lastObj + 1);
    try {
      const parsed = JSON.parse(slice);
      const arr = tryExtractArray(parsed);
      if (arr) return arr;
    } catch {}
  }

  // Partial JSON recovery: extract individual balanced JSON objects inside the output
  const recovered: any[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let objStart = -1;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) objStart = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && objStart !== -1) {
        const chunk = cleaned.slice(objStart, i + 1);
        try {
          const item = JSON.parse(chunk);
          if (item && typeof item === "object" && typeof item.question === "string") {
            recovered.push(item);
          }
        } catch {}
        objStart = -1;
      }
    }
  }

  return recovered;
}

export function makeQuestionFingerprint(question: string, code?: string): string {
  const combined = `${question} ${code || ""}`.toLowerCase();
  return combined.replace(/[^a-z0-9]/g, "").slice(0, 180);
}

function normalizeLanguageTag(raw?: unknown): QuizQuestion["language"] | undefined {
  if (typeof raw !== "string") return undefined;
  const l = raw.toLowerCase().trim();
  if (l === "c") return "c";
  if (l === "cpp" || l === "c++") return "cpp";
  if (l === "java") return "java";
  if (l === "python" || l === "python3" || l === "py") return "python";
  if (l === "javascript" || l === "js") return "javascript";
  return undefined;
}

export function inferPresetGroup(topic: string, type: "mcq" | "output"): PresetGroupId {
  if (type === "output") return "output";
  const t = topic.toLowerCase();
  if (
    /percent|ratio|time\s*&?\s*work|speed|distance|probab|series|logical|aptitude|profit|interest|average/.test(
      t
    )
  ) {
    return "aptitude";
  }
  if (/grammar|verbal|synonym|antonym|sentence|vocabulary|reading|comprehension/.test(t)) {
    return "verbal";
  }
  if (/\bos\b|operating\s*system|dbms|database|sql|network|tcp|http|oop|object[\s-]*oriented/.test(t)) {
    return "cs";
  }
  if (/\b(c|c\+\+|cpp|java|python|javascript)\b/.test(t) && /output|predict|trace/.test(t)) {
    return "output";
  }
  return "dsa";
}

export interface ValidationReport {
  accepted: QuizQuestion[];
  rejectedCount: number;
  rejectionReasons: string[];
}

export function validateAndSanitizeQuestions(
  rawItems: any[],
  existingFingerprints: Set<string> = new Set(),
  defaultPresetGroup?: PresetGroupId
): ValidationReport {
  const accepted: QuizQuestion[] = [];
  const rejectionReasons: string[] = [];
  let rejectedCount = 0;

  for (let idx = 0; idx < rawItems.length; idx++) {
    const item = rawItems[idx];
    if (!item || typeof item !== "object") {
      rejectedCount++;
      rejectionReasons.push("Item is not an object");
      continue;
    }

    const type: "mcq" | "output" = item.type === "output" ? "output" : "mcq";
    const rawQuestion = typeof item.question === "string" ? item.question.trim() : "";
    const rawCode = typeof item.code === "string" ? item.code.trim() : undefined;
    const rawExplanation = typeof item.explanation === "string" ? item.explanation.trim() : "";
    const rawTip = typeof item.tip === "string" ? item.tip.trim() : undefined;
    const rawWorking = typeof item.workingSteps === "string" ? item.workingSteps.trim() : undefined;
    const topic =
      typeof item.topic === "string" && item.topic.trim().length > 0
        ? item.topic.trim().slice(0, 50)
        : "General";

    // Reject HTML markup leakage
    if (
      containsLeakedHtml(rawQuestion) ||
      containsLeakedHtml(rawExplanation) ||
      (rawTip && containsLeakedHtml(rawTip))
    ) {
      rejectedCount++;
      rejectionReasons.push("HTML markup detected");
      continue;
    }

    // Sensible question length
    if (rawQuestion.length < 12 || rawQuestion.length > 1200) {
      rejectedCount++;
      rejectionReasons.push("Question length out of bounds");
      continue;
    }

    // Output questions must contain a code snippet
    if (type === "output" && (!rawCode || rawCode.length < 6 || rawCode.length > 1800)) {
      rejectedCount++;
      rejectionReasons.push("Output question missing valid code snippet");
      continue;
    }

    // Reject exam copy / watermark markers
    const fullText = `${rawQuestion} ${rawExplanation} ${rawCode || ""}`;
    if (EXAM_COPY_MARKERS.some((rx) => rx.test(fullText))) {
      rejectedCount++;
      rejectionReasons.push("Copied exam reference marker detected");
      continue;
    }

    // Exactly 4 distinct options
    if (!Array.isArray(item.options) || item.options.length !== 4) {
      rejectedCount++;
      rejectionReasons.push("Must have exactly 4 options");
      continue;
    }

    const cleanOptions: string[] = [];
    const normalizedOptions = new Set<string>();
    let optionsValid = true;

    for (const opt of item.options) {
      if (typeof opt !== "string") {
        optionsValid = false;
        break;
      }
      const trimmedOpt = opt.trim();
      if (!trimmedOpt || trimmedOpt.length > 240 || containsLeakedHtml(trimmedOpt)) {
        optionsValid = false;
        break;
      }
      const norm = trimmedOpt.toLowerCase().replace(/\s+/g, " ");
      if (normalizedOptions.has(norm)) {
        optionsValid = false;
        break;
      }
      normalizedOptions.add(norm);
      cleanOptions.push(trimmedOpt);
    }

    if (!optionsValid || cleanOptions.length !== 4) {
      rejectedCount++;
      rejectionReasons.push("Options must be 4 distinct non-empty strings without HTML");
      continue;
    }

    // Exactly one valid correctIndex
    const ci = Number(item.correctIndex);
    if (!Number.isInteger(ci) || ci < 0 || ci > 3) {
      rejectedCount++;
      rejectionReasons.push("Invalid correctIndex");
      continue;
    }

    // Non-empty explanation
    if (rawExplanation.length < 12 || rawExplanation.length > 1500) {
      rejectedCount++;
      rejectionReasons.push("Explanation missing or invalid length");
      continue;
    }

    // Duplicate check
    const fp = makeQuestionFingerprint(rawQuestion, rawCode);
    if (!fp || existingFingerprints.has(fp)) {
      rejectedCount++;
      rejectionReasons.push("Duplicate question");
      continue;
    }

    const difficulty: "Easy" | "Medium" | "Hard" =
      item.difficulty === "Easy" || item.difficulty === "Hard" ? item.difficulty : "Medium";

    const presetGroup = inferPresetGroup(topic, type) || defaultPresetGroup || "dsa";
    const inferredLang =
      normalizeLanguageTag(item.language) ||
      (type === "output" ? normalizeLanguageTag(topic) : undefined);

    const candidate: QuizQuestion = {
      id: `ai-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      topic,
      presetGroup,
      language: inferredLang,
      difficulty,
      question: rawQuestion,
      ...(rawCode ? { code: rawCode } : {}),
      options: [cleanOptions[0], cleanOptions[1], cleanOptions[2], cleanOptions[3]],
      correctIndex: ci as 0 | 1 | 2 | 3,
      explanation: rawExplanation,
      ...(rawTip ? { tip: rawTip.slice(0, 300) } : {}),
      ...(rawWorking ? { workingSteps: rawWorking.slice(0, 400) } : {}),
      aiVerified:
        type === "output" && inferredLang && inferredLang !== "python" && inferredLang !== "javascript"
          ? "no"
          : "yes",
      source: "ai",
    };

    // Math verification for aptitude questions
    if (presetGroup === "aptitude") {
      const mathCheck = verifyAptitudeNumericQuestion(candidate);
      if (!mathCheck.valid) {
        rejectedCount++;
        rejectionReasons.push("Aptitude arithmetic check failed");
        continue;
      }
      if (mathCheck.mathVerified) {
        candidate.aiVerified = "math-verified";
      }
    }

    existingFingerprints.add(fp);
    accepted.push(candidate);
  }

  return { accepted, rejectedCount, rejectionReasons };
}
