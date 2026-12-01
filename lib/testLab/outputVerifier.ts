"use client";

import { jsRunner } from "@/lib/runners/javascriptRunner";
import { pythonRunner } from "@/lib/runners/pythonRunner";
import { selectFallbackQuestions } from "@/data/test-bank";
import { TestCaseInput } from "@/lib/runners/types";
import { QuizQuestion } from "@/types/testLab";

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

function outputsMatch(actual: string, expected: string): boolean {
  const a = normalizeOutput(actual);
  const e = normalizeOutput(expected);
  if (!a && !e) return false;
  if (a === e) return true;

  // Allow newline vs single-space difference if single-line option formatting was used
  const aSingle = a.replace(/\s+/g, " ").trim();
  const eSingle = e.replace(/\s+/g, " ").trim();
  if (aSingle === eSingle) return true;

  // Handle single Python zero-arg helper edge case where top-level + fallback call duplicates output
  if (a === `${e}\n${e}`) return true;

  return false;
}

function detectQuestionLanguage(q: QuizQuestion): "javascript" | "python" | null {
  if (q.language === "javascript") return "javascript";
  if (q.language === "python") return "python";
  const t = q.topic.toLowerCase();
  if (t === "javascript" || t === "js") return "javascript";
  if (t === "python" || t === "python3" || t === "py") return "python";
  return null;
}

function getReplacementQuestion(
  lang: "javascript" | "python",
  difficulty: QuizQuestion["difficulty"],
  usedIds: Set<string>,
  language: "english" | "hinglish"
): QuizQuestion | null {
  const pool = selectFallbackQuestions({
    presets: ["output"],
    subtopics: [lang === "javascript" ? "JavaScript" : "Python"],
    difficulty,
    count: 5,
    language,
    excludeIds: Array.from(usedIds),
  });
  const candidate = pool.find((item) => !usedIds.has(item.id));
  if (candidate) {
    usedIds.add(candidate.id);
    return candidate;
  }
  return null;
}

function waitForPyodideReady(timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    let unsubscribe: (() => void) | null = null;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        unsubscribe?.();
        resolve(false);
      }
    }, timeoutMs);

    pythonRunner.preload();
    unsubscribe = pythonRunner.subscribeStatus((status) => {
      if (settled) return;
      if (status === "ready") {
        settled = true;
        clearTimeout(timer);
        unsubscribe?.();
        resolve(true);
      } else if (status === "error") {
        settled = true;
        clearTimeout(timer);
        unsubscribe?.();
        resolve(false);
      }
    });
  });
}

/**
 * Verifies AI-generated JavaScript and Python output-prediction questions in
 * existing sandboxed Web Workers (jsRunner / pythonRunner).
 * - If real output matches marked option -> marks `browser-verified`.
 * - If real output matches another option -> updates `correctIndex` & marks `browser-verified`.
 * - If real output differs and is valid & unique -> fixes `options[correctIndex]` to real output.
 * - If snippet errors unexpectedly, times out, or produces empty/colliding output -> replaces from curated bank.
 */
export async function verifyOutputQuestionsInBrowser(
  questions: QuizQuestion[],
  quizLanguage: "english" | "hinglish" = "english"
): Promise<{
  questions: QuizQuestion[];
  verifiedCount: number;
  fixedCount: number;
  replacedCount: number;
}> {
  const result: QuizQuestion[] = [];
  const usedIds = new Set(questions.map((q) => q.id));

  let verifiedCount = 0;
  let fixedCount = 0;
  let replacedCount = 0;

  // Check if any AI-generated Python snippet exists before paying Pyodide init
  const hasAIPython = questions.some(
    (q) => q.source === "ai" && q.type === "output" && detectQuestionLanguage(q) === "python"
  );

  const pyodideReady = hasAIPython ? await waitForPyodideReady(8000) : false;

  for (const q of questions) {
    if (q.source !== "ai" || q.type !== "output" || !q.code) {
      result.push(q);
      continue;
    }

    const lang = detectQuestionLanguage(q);
    if (!lang) {
      result.push({ ...q, aiVerified: "no" });
      continue;
    }

    if (lang === "python" && !pyodideReady) {
      // Pyodide could not warm up in offline/constrained mode; keep marked unverified
      result.push({ ...q, aiVerified: "no" });
      continue;
    }

    try {
      const dummyCases: TestCaseInput[] = [
        {
          id: 1,
          input: "" as unknown as any[],
          stdin: "",
          expected: "",
          isHidden: false,
        },
      ];

      const runnerRes =
        lang === "javascript"
          ? await jsRunner.run(q.code, "__cf_quiz_noop__", dummyCases, 1500)
          : await pythonRunner.run(q.code, "__cf_quiz_noop__", dummyCases, 2000);

      // Timeout or fatal compilation error -> replace unless an option specifically says Error
      const single = runnerRes.results?.[0];
      const errMsg = single?.error || runnerRes.errorSummary || "";
      const rawOut =
        typeof single?.actual === "string"
          ? single.actual
          : Array.isArray(runnerRes.logs)
          ? runnerRes.logs.join("\n")
          : String(single?.actual ?? "");

      const cleanOut = normalizeOutput(rawOut);
      const markedOpt = q.options[q.correctIndex];

      if (runnerRes.status === "tle") {
        const rep = getReplacementQuestion(lang, q.difficulty, usedIds, quizLanguage);
        if (rep) {
          replacedCount++;
          result.push(rep);
        }
        continue;
      }

      if (errMsg && !cleanOut) {
        // Check if one of the options explicitly matches this error type (e.g., "ReferenceError", "TypeError", "SyntaxError")
        const errorOptionIdx = q.options.findIndex((opt) =>
          errMsg.toLowerCase().includes(opt.toLowerCase().trim()) ||
          opt.toLowerCase().includes("error")
        );
        if (errorOptionIdx !== -1) {
          if (errorOptionIdx !== q.correctIndex) fixedCount++;
          verifiedCount++;
          result.push({
            ...q,
            correctIndex: errorOptionIdx as 0 | 1 | 2 | 3,
            aiVerified: "browser-verified",
          });
        } else {
          const rep = getReplacementQuestion(lang, q.difficulty, usedIds, quizLanguage);
          if (rep) {
            replacedCount++;
            result.push(rep);
          }
        }
        continue;
      }

      if (!cleanOut) {
        const rep = getReplacementQuestion(lang, q.difficulty, usedIds, quizLanguage);
        if (rep) {
          replacedCount++;
          result.push(rep);
        }
        continue;
      }

      // 1. Matches marked option cleanly
      if (outputsMatch(cleanOut, markedOpt)) {
        verifiedCount++;
        result.push({ ...q, aiVerified: "browser-verified" });
        continue;
      }

      // 2. Check if real output matches a DIFFERENT option
      const matchedOtherIdx = q.options.findIndex((opt) => outputsMatch(cleanOut, opt));
      if (matchedOtherIdx !== -1) {
        fixedCount++;
        verifiedCount++;
        result.push({
          ...q,
          correctIndex: matchedOtherIdx as 0 | 1 | 2 | 3,
          aiVerified: "browser-verified",
        });
        continue;
      }

      // 3. Patch the marked option with actual sandboxed output if concise & unique
      const compactOut = cleanOut.includes("\n") ? cleanOut.replace(/\n+/g, " ") : cleanOut;
      const collides = q.options.some(
        (opt, i) => i !== q.correctIndex && opt.trim().toLowerCase() === compactOut.toLowerCase()
      );
      if (compactOut.length > 0 && compactOut.length <= 160 && !collides) {
        const updatedOptions: [string, string, string, string] = [...q.options] as [
          string,
          string,
          string,
          string,
        ];
        updatedOptions[q.correctIndex] = compactOut;
        fixedCount++;
        verifiedCount++;
        result.push({
          ...q,
          options: updatedOptions,
          aiVerified: "browser-verified",
        });
        continue;
      }

      // 4. Otherwise replace with curated verified question
      const rep = getReplacementQuestion(lang, q.difficulty, usedIds, quizLanguage);
      if (rep) {
        replacedCount++;
        result.push(rep);
      }
    } catch {
      result.push({ ...q, aiVerified: "no" });
    }
  }

  return { questions: result, verifiedCount, fixedCount, replacedCount };
}
