import { CodeRunner, RunnerResponse, TestCaseInput, JudgeResponse, ExecutionResult } from "./types";
import { SupportedLanguage } from "@/types/problem";

export interface Judge0RunOptions {
  slug?: string;
  mode?: "run" | "submit";
  customInput?: string;
  timeoutMs?: number;
}

export class Judge0Runner implements CodeRunner {
  private language: SupportedLanguage;

  constructor(language: SupportedLanguage = "cpp") {
    this.language = language;
  }

  setLanguage(lang: SupportedLanguage) {
    this.language = lang;
  }

  async run(
    code: string,
    functionName: string,
    testCases: TestCaseInput[],
    timeoutMs: number = 20000
  ): Promise<RunnerResponse> {
    return this.executeJudge({
      code,
      functionName,
      testCases,
      timeoutMs,
      mode: "run",
    });
  }

  async executeJudge({
    code,
    slug,
    mode = "run",
    customInput,
    functionName,
    testCases,
    timeoutMs = 20000,
  }: {
    code: string;
    slug?: string;
    mode?: "run" | "submit";
    customInput?: string;
    functionName?: string;
    testCases?: TestCaseInput[];
    timeoutMs?: number;
  }): Promise<RunnerResponse> {
    const doFetch = async (isRetry = false): Promise<Response> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch("/api/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            slug,
            language: this.language,
            code,
            mode,
            customInput,
            functionName,
            testCases,
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        return res;
      } catch (err: any) {
        clearTimeout(timer);
        if (!isRetry) {
          // Automatic 1-time retry for transient network hiccups or aborted first attempt
          await new Promise((r) => setTimeout(r, 600));
          return doFetch(true);
        }
        throw err;
      }
    };

    try {
      const res = await doFetch();

      if (!res.ok) {
        const errorText = await res.text();
        let friendlySummary = `Judge service error (${res.status}): ${errorText.slice(0, 160)}`;
        let verdict: "Provider Unavailable / Rate Limited" | "Internal Error" = "Internal Error";

        if (res.status === 429) {
          friendlySummary = "Rate limited, try again in 15 seconds.";
          verdict = "Provider Unavailable / Rate Limited";
        } else if (res.status >= 500) {
          friendlySummary = "Judge unavailable, try again. Cloud compiler service is temporarily unavailable.";
          verdict = "Provider Unavailable / Rate Limited";
        }

        return {
          results: [],
          status: "error",
          totalRuntime: 0,
          allPassed: false,
          logs: [],
          errorSummary: friendlySummary,
          judgeResponse: {
            verdict,
            allPassed: false,
            totalRuntimeMs: 0,
            results: [],
            mode,
            errorSummary: friendlySummary,
          },
        };
      }

      const data = await res.json();

      // If response is already formatted as JudgeResponse
      if (data.verdict !== undefined) {
        const judgeRes = data as JudgeResponse;
        const legacyResults: ExecutionResult[] = judgeRes.results.map((r) => ({
          testCaseId: r.testId,
          passed: r.passed,
          input: r.input !== undefined ? [r.input] : ["[Hidden Test]"],
          expected: r.expectedOutput !== undefined ? r.expectedOutput : "[Hidden Expected]",
          actual: r.actualOutput !== undefined ? r.actualOutput : r.verdict,
          runtime: r.runtimeMs,
          logs: r.stdout ? r.stdout.split("\n") : [],
          error: r.error || (r.passed ? undefined : r.verdict),
        }));

        let runnerStatus: "success" | "failed" | "error" | "tle" = "success";
        if (judgeRes.verdict === "Time Limit Exceeded") runnerStatus = "tle";
        else if (
          judgeRes.verdict === "Compilation Error" ||
          judgeRes.verdict === "Internal Error" ||
          judgeRes.verdict === "Provider Unavailable / Rate Limited"
        ) {
          runnerStatus = "error";
        } else if (!judgeRes.allPassed) {
          runnerStatus = "failed";
        }

        let errorSummary = judgeRes.errorSummary;
        if (!errorSummary && judgeRes.compilationError) {
          errorSummary = `Compilation Error:\n${judgeRes.compilationError.rawMessage}`;
        } else if (!errorSummary && judgeRes.runtimeError) {
          errorSummary = `${judgeRes.runtimeError.type}: ${judgeRes.runtimeError.explanation}\n\n${judgeRes.runtimeError.cleanTraceback}`;
        }

        return {
          results: legacyResults,
          status: runnerStatus,
          totalRuntime: judgeRes.totalRuntimeMs,
          allPassed: judgeRes.allPassed,
          logs: judgeRes.results.flatMap((r) => (r.stdout ? r.stdout.split("\n") : [])),
          errorSummary,
          judgeResponse: judgeRes,
        };
      }

      return data as RunnerResponse;
    } catch (err: any) {
      const isTimeout = err?.name === "AbortError";
      const errorMsg = isTimeout
        ? "Judge unavailable, try again. Cloud compiler did not respond within 20 seconds."
        : "Judge unavailable, try again. Could not reach cloud execution server.";

      return {
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: errorMsg,
        judgeResponse: {
          verdict: "Provider Unavailable / Rate Limited",
          allPassed: false,
          totalRuntimeMs: 0,
          results: [],
          mode,
          errorSummary: errorMsg,
        },
      };
    }
  }
}

export const judge0Runner = new Judge0Runner("cpp");
