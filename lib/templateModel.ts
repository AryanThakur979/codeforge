import { Problem, SupportedLanguage } from "@/types/problem";
import { PROBLEM_IO_SPECS } from "@/data/problems/ioSpecs";
import { getStarterTemplate } from "@/lib/runners/languages.config";
import {
  generateStructuredStarterParts,
  StarterTemplateParts,
} from "@/lib/runners/structuredTemplates";
import { RunnerResponse } from "@/lib/runners/types";

export type { StarterTemplateParts };

function computeFallbackCursorOffset(code: string): number {
  const markers = [
    "Write your solution here",
    "Write your code here",
    "Solve problem:",
    "return ",
    "pass",
  ];
  for (const m of markers) {
    const idx = code.indexOf(m);
    if (idx !== -1) {
      const lineEnd = code.indexOf("\n", idx);
      return lineEnd === -1 ? code.length : lineEnd;
    }
  }
  return 0;
}

export function getStarterParts(
  problem: Problem,
  language: SupportedLanguage
): StarterTemplateParts {
  const ioSpec = PROBLEM_IO_SPECS[problem.slug];
  if (ioSpec?.ioSchema) {
    const parts = generateStructuredStarterParts(ioSpec.ioSchema, language);
    if (parts) {
      return parts;
    }
  }

  let fallback = "";
  if (problem.starterCode && problem.starterCode[language]) {
    fallback = problem.starterCode[language]!;
  } else if (language === "python3" || language === "python") {
    fallback = problem.starterCode?.python3 || problem.starterCode?.python || "";
  }

  if (!fallback) {
    fallback = getStarterTemplate(language, problem.title) || `// Write your ${problem.functionName || "solve"} solution here\n`;
  }

  return {
    head: "",
    slot: fallback,
    tail: "",
    fullCode: fallback,
    hasLockableRegions: false,
    cursorOffsetInSlot: computeFallbackCursorOffset(fallback),
  };
}

export function assembleFullCode(
  head: string,
  slot: string,
  tail: string
): string {
  return head + slot + tail;
}

/**
 * Given a full-file draft and current 3-part template parts, extract the middle
 * `slot` if the document cleanly starts with `head` and ends with `tail`.
 */
export function extractSlotFromFullDocument(
  fullDoc: string,
  parts: StarterTemplateParts
): string | null {
  if (!parts.hasLockableRegions) return fullDoc;

  const normalized = fullDoc.replace(/\r\n/g, "\n");
  const head = parts.head.replace(/\r\n/g, "\n");
  const tail = parts.tail.replace(/\r\n/g, "\n");

  if (normalized.startsWith(head) && normalized.endsWith(tail)) {
    if (normalized.length < head.length + tail.length) return null;
    return normalized.slice(head.length, normalized.length - tail.length);
  }

  // Tolerate minor leading/trailing blank-line differences between starter iterations
  const trimmedHead = head.replace(/\n+$/, "");
  const trimmedTail = tail.replace(/^\n+/, "").replace(/\n+$/, "");
  const normTrimmedEnd = normalized.replace(/\n+$/, "");
  if (
    trimmedHead.length > 0 &&
    trimmedTail.length > 0 &&
    normTrimmedEnd.startsWith(trimmedHead) &&
    normTrimmedEnd.endsWith(trimmedTail)
  ) {
    const afterHead = normTrimmedEnd.slice(trimmedHead.length);
    const tailIdx = afterHead.lastIndexOf(trimmedTail);
    if (tailIdx >= 0) {
      return afterHead.slice(0, tailIdx).replace(/^\n+/, "").replace(/\n+$/, "");
    }
  }

  return null;
}

export interface LockedBoundaryInfo {
  isLocked: boolean;
  headLen: number;
  tailLen: number;
  slotFrom: number;
  slotTo: number;
  headLineCount: number;
  tailLineCount: number;
  totalLines: number;
}

export function computeLockedBoundaries(
  docText: string,
  parts: StarterTemplateParts,
  editFullFile: boolean
): LockedBoundaryInfo {
  const totalLines = docText.split("\n").length;
  if (editFullFile || !parts.hasLockableRegions) {
    return {
      isLocked: false,
      headLen: 0,
      tailLen: 0,
      slotFrom: 0,
      slotTo: docText.length,
      headLineCount: 0,
      tailLineCount: 0,
      totalLines,
    };
  }

  const headLen = parts.head.length;
  const tailLen = parts.tail.length;

  // Guard: if document length or markers don't match expected head/tail (e.g. legacy full-file), do not corrupt offsets
  if (
    docText.length < headLen + tailLen ||
    (headLen > 0 && !docText.startsWith(parts.head)) ||
    (tailLen > 0 && !docText.endsWith(parts.tail))
  ) {
    return {
      isLocked: false,
      headLen: 0,
      tailLen: 0,
      slotFrom: 0,
      slotTo: docText.length,
      headLineCount: 0,
      tailLineCount: 0,
      totalLines,
    };
  }

  const headLineCount = headLen > 0 ? parts.head.split("\n").length - 1 : 0;
  // Number of lines strictly belonging to tail after the boundary newline
  const tailLineCount = tailLen > 1 ? parts.tail.slice(1).split("\n").length : 0;

  return {
    isLocked: true,
    headLen,
    tailLen,
    slotFrom: headLen,
    slotTo: docText.length - tailLen,
    headLineCount,
    tailLineCount,
    totalLines,
  };
}

/**
 * Inspect compiler and runtime errors to see if any error occurred inside
 * the locked I/O `head` or `tail` region (e.g. mismatched signature/name/return type).
 */
export function isErrorInLockedRegion(
  response: RunnerResponse | null,
  docText: string,
  parts: StarterTemplateParts,
  editFullFile: boolean
): boolean {
  if (!response || editFullFile || !parts.hasLockableRegions) return false;
  const bounds = computeLockedBoundaries(docText, parts, editFullFile);
  if (!bounds.isLocked) return false;

  const isLineLocked = (line: number) =>
    (bounds.headLineCount > 0 && line >= 1 && line <= bounds.headLineCount) ||
    (bounds.tailLineCount > 0 && line >= bounds.totalLines - bounds.tailLineCount + 1);

  const compErrors = response.judgeResponse?.compilationError?.errors || [];
  for (const err of compErrors) {
    if (err?.line && isLineLocked(err.line)) return true;
  }

  const textBlobs = [
    response.judgeResponse?.compilationError?.rawMessage || "",
    response.judgeResponse?.runtimeError?.cleanTraceback || "",
    response.errorSummary || "",
    ...(response.results || []).map((r) => r.error || ""),
  ].join("\n");

  // Parse line numbers across Python / GCC / Clang / Java / Go / Rust / JS formats
  const linePatterns = [
    /File "[^"]+", line (\d+)/gi,
    /(?:solution\.[a-z]+|Main\.java|Main\.kt|Solution\.cs|input_file\.[a-z]+):(\d+)/gi,
    /line (\d+)/gi,
  ];
  for (const pat of linePatterns) {
    let match: RegExpExecArray | null;
    while ((match = pat.exec(textBlobs)) !== null) {
      const ln = parseInt(match[1], 10);
      if (ln > 0 && isLineLocked(ln)) return true;
    }
  }

  // Catch missing/renamed entry stub errors triggered from `tail` caller
  if (
    /(compute_answer|computeAnswer|ComputeAnswer)\b.*\b(is not defined|cannot find symbol|undefined|undeclared|not found)/i.test(
      textBlobs
    ) ||
    /(NameError|ReferenceError):.*\b(compute_answer|computeAnswer|solve)\b/i.test(textBlobs)
  ) {
    return true;
  }

  return false;
}
