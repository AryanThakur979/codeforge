import { CodeRunner, RunnerResponse, ExecutionResult, TestCaseInput } from "./types";

const WORKER_SCRIPT = `
function compareTokens(actual, expected) {
  function toCleanTokens(val) {
    if (val === null || val === undefined) return [];
    let s = typeof val === "object" ? JSON.stringify(val) : String(val);
    s = s.replace(/\\[/g, " ").replace(/\\]/g, " ").replace(/,/g, " ");
    return s.trim().split(/\\s+/).filter(Boolean);
  }

  const aTokens = toCleanTokens(actual);
  const eTokens = toCleanTokens(expected);

  if (aTokens.length !== eTokens.length) return false;

  for (let i = 0; i < aTokens.length; i++) {
    const a = aTokens[i];
    const e = eTokens[i];
    if (a === e) continue;

    const numA = Number(a);
    const numE = Number(e);
    if (!isNaN(numA) && !isNaN(numE) && Math.abs(numA - numE) <= 1e-5) {
      continue;
    }

    if (
      (a.toLowerCase() === "true" || a.toLowerCase() === "false") &&
      a.toLowerCase() === e.toLowerCase()
    ) {
      continue;
    }

    return false;
  }
  return true;
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  if (typeof a === "object") {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
      if (!deepEqual(a[key], b[key])) return false;
    }
    return true;
  }

  return false;
}

self.onmessage = function (e) {
  const { type, code, functionName, testCase, testCases } = e.data;
  const capturedLogs = [];

  const originalLog = console.log;
  console.log = function (...args) {
    try {
      capturedLogs.push(
        args
          .map((arg) => (typeof arg === "object" ? JSON.stringify(arg) : String(arg)))
          .join(" ")
      );
    } catch {
      capturedLogs.push(String(args));
    }
  };

  if (type === "compile_check") {
    try {
      new Function("require", "process", code);
      self.postMessage({ type: "compile_success" });
    } catch (err) {
      self.postMessage({
        type: "compilation_error",
        error: err.message || String(err),
      });
    }
    return;
  }

  function executeTestCase(tc) {
    capturedLogs.length = 0;

    let stdinStr = "";
    if (tc.stdin !== undefined) {
      stdinStr = String(tc.stdin);
    } else if (typeof tc.input === "string") {
      stdinStr = tc.input;
    } else if (Array.isArray(tc.input) && tc.input.length === 1 && typeof tc.input[0] === "string") {
      stdinStr = tc.input[0];
    } else if (Array.isArray(tc.input)) {
      stdinStr = tc.input.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join("\\n");
    } else {
      stdinStr = String(tc.input || "");
    }

    let actual = null;
    let passed = false;
    let error = undefined;
    const start = performance.now();

    try {
      const fakeFs = {
        readFileSync: function () {
          return stdinStr;
        },
      };

      const runnerFn = new Function(
        "require",
        "process",
        code +
          "; return { " +
          "fn: typeof " + (functionName || "null") + " === 'function' ? " + (functionName || "null") + " : null, " +
          "solve: typeof solve === 'function' ? solve : null " +
          "};"
      );

      const scope = runnerFn(
        function (mod) {
          if (mod === "fs") return fakeFs;
          return {};
        },
        {
          stdin: {
            read: () => stdinStr,
          },
        }
      );

      if (scope.fn && Array.isArray(tc.input) && typeof tc.input !== "string") {
        let clonedInput;
        try {
          clonedInput = JSON.parse(JSON.stringify(tc.input));
        } catch {
          clonedInput = tc.input;
        }
        actual = scope.fn(...clonedInput);
        passed = deepEqual(actual, tc.expected) || compareTokens(actual, tc.expected);
      } else {
        if (scope.solve && capturedLogs.length === 0) {
          scope.solve();
        }
        const stdoutStr = capturedLogs.join("\\n");
        actual = stdoutStr;
        passed = compareTokens(stdoutStr, tc.expected);
      }
    } catch (runErr) {
      passed = false;
      error = runErr.message || String(runErr);
    }

    const end = performance.now();
    const duration = end - start;

    return {
      testCaseId: tc.id,
      passed,
      input: tc.input,
      expected: tc.expected,
      actual,
      runtime: duration,
      logs: [...capturedLogs],
      error,
    };
  }

  if (type === "run_single_test") {
    try {
      const res = executeTestCase(testCase || {});
      self.postMessage({
        type: "single_test_result",
        result: res,
        logs: [...capturedLogs],
      });
    } catch (err) {
      self.postMessage({
        type: "error",
        error: err.message || String(err),
        logs: capturedLogs,
      });
    }
    return;
  }

  // Fallback batch mode
  try {
    const results = [];
    let allPassed = true;
    let totalRuntime = 0;

    for (const tc of testCases || []) {
      const r = executeTestCase(tc);
      if (!r.passed) allPassed = false;
      totalRuntime += r.runtime;
      results.push(r);
    }

    self.postMessage({
      type: "success",
      results,
      allPassed,
      totalRuntime,
      logs: [...capturedLogs],
    });
  } catch (err) {
    self.postMessage({
      type: "error",
      error: err.message || String(err),
      logs: capturedLogs,
    });
  }
};
`;

export class JavaScriptRunner implements CodeRunner {
  private worker: Worker | null = null;

  private getOrCreateWorker(): Worker {
    if (!this.worker) {
      const blob = new Blob([WORKER_SCRIPT], { type: "application/javascript" });
      const blobUrl = URL.createObjectURL(blob);
      this.worker = new Worker(blobUrl);
    }
    return this.worker;
  }

  public terminateWorker(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {}
      this.worker = null;
    }
  }

  private executeWorkerTask(task: any, timeoutMs: number): Promise<any> {
    return new Promise((resolve) => {
      const worker = this.getOrCreateWorker();
      let timer: ReturnType<typeof setTimeout> | null = null;
      let isResolved = false;

      const cleanup = () => {
        if (timer) clearTimeout(timer);
      };

      timer = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          cleanup();
          resolve({ type: "timeout" });
        }
      }, timeoutMs);

      const messageHandler = (e: MessageEvent) => {
        if (!isResolved) {
          isResolved = true;
          cleanup();
          worker.removeEventListener("message", messageHandler);
          resolve(e.data);
        }
      };

      worker.addEventListener("message", messageHandler);
      worker.postMessage(task);
    });
  }

  public async run(
    code: string,
    functionName: string,
    testCases: TestCaseInput[],
    perTestTimeoutMs = 3000
  ): Promise<RunnerResponse> {
    if (!testCases || testCases.length === 0) {
      return {
        results: [],
        status: "success",
        totalRuntime: 0,
        allPassed: true,
        logs: [],
      };
    }

    // Step 1: Pre-compile syntax check
    const compileCheck = await this.executeWorkerTask(
      { type: "compile_check", code, functionName },
      perTestTimeoutMs
    );

    if (compileCheck.type === "timeout") {
      this.terminateWorker();
      return {
        results: [],
        status: "tle",
        totalRuntime: perTestTimeoutMs,
        allPassed: false,
        logs: [],
        errorSummary: `Time Limit Exceeded: JavaScript syntax evaluation timed out after ${perTestTimeoutMs / 1000}s.`,
        judgeResponse: {
          verdict: "Time Limit Exceeded",
          allPassed: false,
          totalRuntimeMs: perTestTimeoutMs,
          results: [],
          mode: "run",
        },
      };
    }

    if (compileCheck.type === "compilation_error") {
      return {
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: [],
        errorSummary: `SyntaxError: ${compileCheck.error || "JavaScript syntax error"}`,
        judgeResponse: {
          verdict: "Compilation Error",
          allPassed: false,
          totalRuntimeMs: 0,
          results: [],
          mode: "run",
          compilationError: {
            rawMessage: compileCheck.error || "JavaScript syntax error",
            errors: [
              {
                line: 1,
                message: compileCheck.error || "JavaScript syntax error",
              },
            ],
          },
        },
      };
    }

    // Step 2: Run each test case with hard 3.0s timeout
    const results: ExecutionResult[] = [];
    let totalRuntime = 0;
    let allPassed = true;
    let hasTimeout = false;

    for (const tc of testCases) {
      const taskRes = await this.executeWorkerTask(
        { type: "run_single_test", code, functionName, testCase: tc },
        perTestTimeoutMs
      );

      if (taskRes.type === "timeout") {
        hasTimeout = true;
        allPassed = false;
        results.push({
          testCaseId: tc.id,
          passed: false,
          input: tc.input,
          expected: tc.expected,
          actual: "Time Limit Exceeded (> 3.0s)",
          runtime: perTestTimeoutMs,
          error: `Time Limit Exceeded: JavaScript execution timed out after ${perTestTimeoutMs / 1000}s. Check for infinite loops.`,
          logs: [],
          isTimeout: true,
        });
        // Infinite loop killed worker -> terminate and reset
        this.terminateWorker();
      } else if (taskRes.type === "single_test_result") {
        const r = taskRes.result;
        if (!r.passed) allPassed = false;
        totalRuntime += r.runtime || 0;
        results.push(r);
      } else {
        allPassed = false;
        results.push({
          testCaseId: tc.id,
          passed: false,
          input: tc.input,
          expected: tc.expected,
          actual: "Execution Error",
          runtime: 0,
          error: taskRes.error || "JavaScript evaluation failed",
          logs: taskRes.logs || [],
        });
      }
    }

    let verdict: "Accepted" | "Wrong Answer" | "Time Limit Exceeded" = "Accepted";
    let status: "success" | "failed" | "tle" = "success";

    if (hasTimeout) {
      verdict = "Time Limit Exceeded";
      status = "tle";
    } else if (!allPassed) {
      verdict = "Wrong Answer";
      status = "failed";
    }

    return {
      results,
      status,
      totalRuntime: Math.round(totalRuntime),
      allPassed,
      logs: results.flatMap((r) => r.logs || []),
      judgeResponse: {
        verdict,
        allPassed,
        totalRuntimeMs: Math.round(totalRuntime),
        results: results.map((r) => ({
          testId: r.testCaseId,
          passed: r.passed,
          verdict: r.passed ? "Accepted" : r.isTimeout ? "Time Limit Exceeded" : "Wrong Answer",
          input: typeof r.input === "object" ? JSON.stringify(r.input) : String(r.input ?? ""),
          expectedOutput: typeof r.expected === "object" ? JSON.stringify(r.expected) : String(r.expected ?? ""),
          actualOutput: typeof r.actual === "object" ? JSON.stringify(r.actual) : String(r.actual ?? ""),
          runtimeMs: r.runtime || 0,
          stdout: (r.logs || []).join("\n"),
          isHidden: false,
          error: r.error,
        })),
        mode: "run",
      },
    };
  }
}

export const jsRunner = new JavaScriptRunner();
