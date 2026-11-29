import { CodeRunner, RunnerResponse, TestCaseInput } from "./types";

export type PyodideStatus = "idle" | "loading" | "ready" | "error";

// Standalone Python test runner harness executed in Pyodide WebAssembly
const PYTHON_HARNESS = `import io
import json
import sys
import time
import traceback
import inspect

def _compare_tokens(act, exp):
    def _to_clean_tokens(val):
        if val is None:
            return []
        if isinstance(val, (list, tuple)):
            s = " ".join(str(x) for x in val)
        else:
            s = str(val)
        s = s.replace("[", " ").replace("]", " ").replace(",", " ")
        return s.strip().split()

    act_tokens = _to_clean_tokens(act)
    exp_tokens = _to_clean_tokens(exp)
    if len(act_tokens) != len(exp_tokens):
        return False
    for a, e in zip(act_tokens, exp_tokens):
        if a == e:
            continue
        try:
            if abs(float(a) - float(e)) <= 1e-5:
                continue
        except Exception:
            pass
        if a.lower() in ("true", "false") and a.lower() == e.lower():
            continue
        return False
    return True

_orig_stdout = sys.stdout
_orig_stdin = sys.stdin
_captured_stdout = io.StringIO()
sys.stdout = _captured_stdout

_ns = {"__name__": "__main__", "__doc__": None}

try:
    _compiled_code = compile(_USER_CODE, "solution.py", "exec")
    exec(_compiled_code, _ns)
except SyntaxError as _syn_err:
    sys.stdout = _orig_stdout
    sys.stdin = _orig_stdin
    _line = _syn_err.lineno or 1
    _col = _syn_err.offset or 1
    _msg = _syn_err.msg or str(_syn_err)
    _line_text = (_syn_err.text or "").rstrip("\\r\\n")
    _caret = " " * max(0, _col - 1) + "^" if _col > 0 else ""
    _raw_msg = f'File "solution.py", line {_line}\\n    {_line_text}\\n    {_caret}\\nSyntaxError: {_msg}'
    _result_payload = json.dumps({
        "type": "compilation_error",
        "errorType": "SyntaxError",
        "line": _line,
        "column": _col,
        "message": _msg,
        "rawMessage": _raw_msg,
        "logs": _captured_stdout.getvalue().splitlines()
    })
except Exception as _compile_err:
    sys.stdout = _orig_stdout
    sys.stdin = _orig_stdin
    _tb = traceback.format_exc()
    _user_tb_lines = [
        l for l in _tb.splitlines()
        if "solution.py" in l or not any(x in l for x in ("_pyodide", "importlib", "CodeRunner"))
    ]
    _clean_tb = "\\n".join(_user_tb_lines)
    _result_payload = json.dumps({
        "type": "runtime_error",
        "errorType": type(_compile_err).__name__,
        "error": str(_compile_err),
        "explanation": f"{type(_compile_err).__name__}: {str(_compile_err)}",
        "cleanTraceback": _clean_tb,
        "logs": _captured_stdout.getvalue().splitlines()
    })
else:
    if globals().get("_COMPILE_CHECK_ONLY"):
        sys.stdout = _orig_stdout
        sys.stdin = _orig_stdin
        _result_payload = json.dumps({
            "type": "compile_success",
            "logs": _captured_stdout.getvalue().splitlines()
        })
    else:
        try:
            if globals().get("_SINGLE_TEST_JSON"):
                _raw_cases = [json.loads(_SINGLE_TEST_JSON)]
            else:
                _raw_cases = json.loads(_TEST_CASES_JSON)

            _results = []
            _all_passed = True
            _total_runtime = 0.0

            _fn = _ns.get(_FUNCTION_NAME) or globals().get(_FUNCTION_NAME)
            if not _fn and "Solution" in _ns:
                try:
                    _sol_inst = _ns["Solution"]()
                    _fn = getattr(_sol_inst, _FUNCTION_NAME, None)
                except Exception:
                    pass

            if not _fn:
                _candidates = [v for k, v in _ns.items() if callable(v) and not k.startswith("_")]
                if len(_candidates) == 1:
                    _fn = _candidates[0]

            for _tc in _raw_cases:
                _t_id = _tc.get("id", 1)
                _inputs = _tc.get("input")
                _expected = _tc.get("expected")
                _stdin_input = _tc.get("stdin")

                if _stdin_input is not None:
                    _stdin_str = str(_stdin_input)
                elif isinstance(_inputs, str):
                    _stdin_str = _inputs
                elif isinstance(_inputs, list) and len(_inputs) == 1 and isinstance(_inputs[0], str):
                    _stdin_str = _inputs[0]
                elif isinstance(_inputs, list):
                    _stdin_str = "\\n".join(str(x) for x in _inputs)
                else:
                    _stdin_str = str(_inputs)

                _tc_stdout = io.StringIO()
                sys.stdout = _tc_stdout
                sys.stdin = io.StringIO(_stdin_str)

                _t_start = time.perf_counter()
                _passed = False
                _actual = None
                _error_str = None

                try:
                    _takes_args = False
                    if _fn and callable(_fn):
                        try:
                            _sig = inspect.signature(_fn)
                            _takes_args = len(_sig.parameters) > 0
                        except Exception:
                            _takes_args = True

                    if _fn and callable(_fn) and _takes_args and isinstance(_inputs, list) and not isinstance(_inputs, str):
                        _actual_res = _fn(*_inputs)
                        _t_end = time.perf_counter()
                        _duration = (_t_end - _t_start) * 1000.0
                        _total_runtime += _duration

                        _norm_actual = list(_actual_res) if isinstance(_actual_res, tuple) else _actual_res
                        _norm_expected = list(_expected) if isinstance(_expected, tuple) else _expected

                        if _norm_actual == _norm_expected:
                            _passed = True
                        elif _compare_tokens(_actual_res, _expected):
                            _passed = True
                        else:
                            _passed = False
                        _actual = _actual_res
                    else:
                        _run_ns = {"__name__": "__main__", "__doc__": None}
                        _run_code = compile(_USER_CODE, "solution.py", "exec")
                        exec(_run_code, _run_ns)
                        if "solve" in _run_ns and callable(_run_ns["solve"]):
                            _run_ns["solve"]()
                        elif "main" in _run_ns and callable(_run_ns["main"]):
                            _run_ns["main"]()
                        elif _fn and callable(_fn) and not _takes_args:
                            _fn()

                        _t_end = time.perf_counter()
                        _duration = (_t_end - _t_start) * 1000.0
                        _total_runtime += _duration

                        _out_str = _tc_stdout.getvalue().strip()
                        _passed = _compare_tokens(_out_str, _expected)
                        _actual = _out_str
                except Exception as _test_err:
                    _t_end = time.perf_counter()
                    _duration = (_t_end - _t_start) * 1000.0
                    _total_runtime += _duration
                    _passed = False
                    _error_str = f"{type(_test_err).__name__}: {str(_test_err)}"

                if not _passed:
                    _all_passed = False

                _results.append({
                    "testCaseId": _t_id,
                    "passed": _passed,
                    "input": _inputs,
                    "expected": _expected,
                    "actual": _actual,
                    "runtime": round(_duration, 2),
                    "error": _error_str,
                    "logs": _tc_stdout.getvalue().splitlines()
                })

            sys.stdout = _orig_stdout
            sys.stdin = _orig_stdin

            if globals().get("_SINGLE_TEST_JSON"):
                _result_payload = json.dumps({
                    "type": "single_test_result",
                    "result": _results[0],
                    "logs": _captured_stdout.getvalue().splitlines()
                })
            else:
                _result_payload = json.dumps({
                    "type": "success",
                    "results": _results,
                    "allPassed": _all_passed,
                    "totalRuntime": round(_total_runtime, 2),
                    "logs": _captured_stdout.getvalue().splitlines()
                })
        except Exception as _harness_err:
            sys.stdout = _orig_stdout
            sys.stdin = _orig_stdin
            _result_payload = json.dumps({
                "type": "harness_error",
                "error": f"Internal judge error, not your fault: {str(_harness_err)}",
                "logs": _captured_stdout.getvalue().splitlines()
            })

_result_payload
`;

// Web Worker code embedded as string to avoid bundling/CORS issues
const PYODIDE_WORKER_SCRIPT = `
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

let pyodideInstance = null;
let isInitializing = false;

async function initPyodide() {
  if (pyodideInstance) return pyodideInstance;
  if (isInitializing) {
    while (isInitializing) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return pyodideInstance;
  }

  isInitializing = true;
  try {
    self.postMessage({ type: "status", status: "loading" });
    pyodideInstance = await loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
    });
    self.postMessage({ type: "status", status: "ready" });
    return pyodideInstance;
  } catch (err) {
    self.postMessage({ type: "status", status: "error", error: err.message });
    throw err;
  } finally {
    isInitializing = false;
  }
}

self.onmessage = async function (e) {
  const { type, code, functionName, testCase, testCases } = e.data;

  if (type === "init") {
    try {
      await initPyodide();
    } catch (e) {}
    return;
  }

  if (type === "compile_check") {
    try {
      const py = await initPyodide();
      py.globals.set("_USER_CODE", code);
      py.globals.set("_COMPILE_CHECK_ONLY", true);
      py.globals.set("_FUNCTION_NAME", functionName || "solve");
      py.globals.set("_TEST_CASES_JSON", "[]");
      py.globals.set("_SINGLE_TEST_JSON", null);

      const pythonRunnerCode = ${JSON.stringify(PYTHON_HARNESS)};
      const rawJson = await py.runPythonAsync(pythonRunnerCode);
      const parsed = JSON.parse(rawJson);
      self.postMessage(parsed);
    } catch (outerErr) {
      self.postMessage({
        type: "error",
        error: outerErr.message || String(outerErr),
        logs: [],
      });
    }
    return;
  }

  if (type === "run_single_test") {
    try {
      const py = await initPyodide();
      py.globals.set("_USER_CODE", code);
      py.globals.set("_COMPILE_CHECK_ONLY", false);
      py.globals.set("_FUNCTION_NAME", functionName || "solve");
      py.globals.set("_SINGLE_TEST_JSON", JSON.stringify(testCase || {}));
      py.globals.set("_TEST_CASES_JSON", "[]");

      const pythonRunnerCode = ${JSON.stringify(PYTHON_HARNESS)};
      const rawJson = await py.runPythonAsync(pythonRunnerCode);
      const parsed = JSON.parse(rawJson);
      self.postMessage(parsed);
    } catch (outerErr) {
      self.postMessage({
        type: "error",
        error: outerErr.message || String(outerErr),
        logs: [],
      });
    }
    return;
  }

  if (type === "run") {
    try {
      const py = await initPyodide();
      py.globals.set("_USER_CODE", code);
      py.globals.set("_COMPILE_CHECK_ONLY", false);
      py.globals.set("_FUNCTION_NAME", functionName || "solve");
      py.globals.set("_TEST_CASES_JSON", JSON.stringify(testCases || []));
      py.globals.set("_SINGLE_TEST_JSON", null);

      const pythonRunnerCode = ${JSON.stringify(PYTHON_HARNESS)};
      const rawJson = await py.runPythonAsync(pythonRunnerCode);
      const parsed = JSON.parse(rawJson);
      self.postMessage(parsed);
    } catch (outerErr) {
      self.postMessage({
        type: "error",
        error: outerErr.message || String(outerErr),
        logs: [],
      });
    }
  }
};
`;

export class PythonRunner implements CodeRunner {
  private worker: Worker | null = null;
  private status: PyodideStatus = "idle";
  private statusListeners: Array<(status: PyodideStatus) => void> = [];

  constructor() {}

  public getStatus(): PyodideStatus {
    return this.status;
  }

  public subscribeStatus(listener: (status: PyodideStatus) => void): () => void {
    this.statusListeners.push(listener);
    listener(this.status);
    return () => {
      this.statusListeners = this.statusListeners.filter((l) => l !== listener);
    };
  }

  private notifyStatus(status: PyodideStatus) {
    this.status = status;
    this.statusListeners.forEach((l) => l(status));
  }

  private getOrCreateWorker(): Worker {
    if (!this.worker) {
      const blob = new Blob([PYODIDE_WORKER_SCRIPT], {
        type: "application/javascript",
      });
      const blobUrl = URL.createObjectURL(blob);
      this.worker = new Worker(blobUrl);

      this.worker.addEventListener("message", (e) => {
        if (e.data?.type === "status") {
          this.notifyStatus(e.data.status);
        }
      });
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

  public preload(): void {
    if (this.status === "ready" || this.status === "loading") return;
    try {
      const worker = this.getOrCreateWorker();
      this.notifyStatus("loading");
      worker.postMessage({ type: "init" });
    } catch (e) {
      this.notifyStatus("error");
    }
  }

  public retryPreload(): void {
    this.terminateWorker();
    this.status = "idle";
    this.preload();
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
        const msg = e.data;
        if (msg.type === "status") return;

        if (!isResolved) {
          isResolved = true;
          cleanup();
          worker.removeEventListener("message", messageHandler);
          resolve(msg);
        }
      };

      worker.addEventListener("message", messageHandler);
      worker.postMessage(task);
    });
  }

  private formatErrorResponse(msg: any): RunnerResponse {
    if (msg.type === "compilation_error") {
      return {
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: msg.logs || [],
        errorSummary: `SyntaxError: ${msg.message || "Compilation error"} (line ${msg.line || 1})`,
        judgeResponse: {
          verdict: "Compilation Error",
          allPassed: false,
          totalRuntimeMs: 0,
          results: [],
          mode: "run",
          compilationError: {
            rawMessage: msg.rawMessage || msg.message,
            errors: [
              {
                line: msg.line || 1,
                column: msg.column || 1,
                message: msg.message,
              },
            ],
          },
        },
      };
    }

    if (msg.type === "runtime_error") {
      return {
        results: [],
        status: "error",
        totalRuntime: 0,
        allPassed: false,
        logs: msg.logs || [],
        errorSummary: `${msg.errorType || "RuntimeError"}: ${msg.error || "Execution failed"}`,
        judgeResponse: {
          verdict: "Runtime Error",
          allPassed: false,
          totalRuntimeMs: 0,
          results: [],
          mode: "run",
          runtimeError: {
            type: msg.errorType || "RuntimeError",
            explanation: msg.explanation || msg.error,
            cleanTraceback: msg.cleanTraceback || msg.error,
          },
        },
      };
    }

    return {
      results: [],
      status: "error",
      totalRuntime: 0,
      allPassed: false,
      logs: msg.logs || [],
      errorSummary: msg.error || "Internal judge error, not your fault",
    };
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
        errorSummary: "Time Limit Exceeded: Compilation or global scope execution exceeded limit.",
        judgeResponse: {
          verdict: "Time Limit Exceeded",
          allPassed: false,
          totalRuntimeMs: perTestTimeoutMs,
          results: [],
          mode: "run",
        },
      };
    }

    if (
      compileCheck.type === "compilation_error" ||
      compileCheck.type === "runtime_error" ||
      compileCheck.type === "harness_error"
    ) {
      return this.formatErrorResponse(compileCheck);
    }

    // Step 2: Execute each test case individually with hard 3.0s timeout
    const results: any[] = [];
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
          error: `Time Limit Exceeded: Execution took longer than ${perTestTimeoutMs / 1000}s. Check for infinite loops.`,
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
      } else if (
        taskRes.type === "compilation_error" ||
        taskRes.type === "runtime_error" ||
        taskRes.type === "harness_error"
      ) {
        return this.formatErrorResponse(taskRes);
      } else {
        allPassed = false;
        results.push({
          testCaseId: tc.id,
          passed: false,
          input: tc.input,
          expected: tc.expected,
          actual: "Execution Error",
          runtime: 0,
          error: taskRes.error || "Test execution failed",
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

export const pythonRunner = new PythonRunner();
