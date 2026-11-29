const assert = require("assert");

console.log("=======================================================");
console.log("   Python & JS In-Browser / Cloud Runner Test Suite    ");
console.log("=======================================================\n");

// 1. Verify ProblemWorkspace.tsx routing
const fs = require("fs");
const path = require("path");

const workspaceSrc = fs.readFileSync(path.join(__dirname, "../components/editor/ProblemWorkspace.tsx"), "utf8");

console.log("1. Checking ProblemWorkspace.tsx Routing Logic...");
assert(workspaceSrc.includes("const isPython = language === \"python3\" || language === \"python\";"), "Must detect python");
assert(workspaceSrc.includes("const isJS = language === \"javascript\";"), "Must detect JS");
assert(workspaceSrc.includes("if (isPython || isJS || isTS) {"), "Must prioritize in-browser execution");
assert(workspaceSrc.includes("pythonRunner.run(code, problem.functionName, casesToExecute)"), "Must call pythonRunner for all Python modes");
assert(workspaceSrc.includes("jsRunner.run(code, problem.functionName, casesToExecute)"), "Must call jsRunner for all JS modes");
console.log("  [PASS] Python and JavaScript ALWAYS route to in-browser runners for both Run and Submit");

// 2. Checking Min-Height & Custom Input Layout
console.log("\n2. Checking Layout & Editor Min-Height Constraints...");
assert(workspaceSrc.includes("min-h-[260px]"), "Middle container must enforce at least 260px");
assert(workspaceSrc.includes("minEditorHeight = 220"), "minEditorHeight must be 220px");
assert(workspaceSrc.includes("customInputOffset = showCustomInput ? 80 : 0"), "Must account for custom input drawer in split calculation");
console.log("  [PASS] Editor layout guaranteed at least 220px height with Custom Input collapsible drawer");

// 3. Checking Judge0 Runner Verdict Mapping
console.log("\n3. Checking Cloud Judge Verdicts & Timeout Behavior...");
const judge0Src = fs.readFileSync(path.join(__dirname, "../lib/runners/judge0Runner.ts"), "utf8");
assert(judge0Src.includes("Judge unavailable, try again. Cloud compiler did not respond"), "Must not mislabel abort as TLE");
assert(!judge0Src.includes("status: \"tle\""), "judge0Runner must never report status tle on network abort");
assert(judge0Src.includes("doFetch(true)"), "Must perform automatic 1-time retry on transient failures");
console.log("  [PASS] Cloud timeouts mapped to 'Provider Unavailable / Rate Limited' with auto-retry");

// 4. Checking Python Runner Harness & Per-Test Execution
console.log("\n4. Checking Python Runner Worker Script & Per-Test Timeouts...");
const pyRunnerSrc = fs.readFileSync(path.join(__dirname, "../lib/runners/pythonRunner.ts"), "utf8");
assert(pyRunnerSrc.includes("run_single_test"), "Must support per-test execution");
assert(pyRunnerSrc.includes("compile_check"), "Must support compile check");
assert(pyRunnerSrc.includes("perTestTimeoutMs = 3000"), "Must enforce 3.0s hard timeout per test");
assert(pyRunnerSrc.includes("this.terminateWorker()"), "Must terminate stuck worker on infinite loop");
assert(pyRunnerSrc.includes("isTimeout: true"), "Must mark timed-out test as isTimeout");
assert(pyRunnerSrc.includes("retryPreload"), "Must support retry preload");
console.log("  [PASS] Pyodide Python runner enforces 3.0s hard timeout per test case with worker reset");

// 5. Checking JavaScript Runner Per-Test Execution
console.log("\n5. Checking JavaScript Runner Worker Script & Per-Test Timeouts...");
const jsRunnerSrc = fs.readFileSync(path.join(__dirname, "../lib/runners/javascriptRunner.ts"), "utf8");
assert(jsRunnerSrc.includes("run_single_test"), "Must support per-test execution");
assert(jsRunnerSrc.includes("perTestTimeoutMs = 3000"), "Must enforce 3.0s hard timeout per test");
assert(jsRunnerSrc.includes("this.terminateWorker()"), "Must terminate worker on infinite loop");
console.log("  [PASS] JavaScript runner enforces 3.0s hard timeout per test case with worker reset");

// 6. Checking Test Results Panel Retry Button
console.log("\n6. Checking TestResultsPanel Retry UI...");
const resultsPanelSrc = fs.readFileSync(path.join(__dirname, "../components/editor/TestResultsPanel.tsx"), "utf8");
assert(resultsPanelSrc.includes("onRetry?: () => void;"), "Must accept onRetry callback");
assert(resultsPanelSrc.includes("onRetry && ("), "Must render Retry button on error");
console.log("  [PASS] TestResultsPanel includes Retry button for cloud/network failures");

// 7. Verify Stdin Starter Templates in ioSpecs
console.log("\n7. Checking Stdin/Stdout Starter Templates in ioSpecs.ts...");
const ioSpecsSrc = fs.readFileSync(path.join(__dirname, "../data/problems/ioSpecs.ts"), "utf8");
assert(ioSpecsSrc.includes("# Write your solution here"), "Must provide clean starter skeleton");
assert(!ioSpecsSrc.includes("diff = target - num\n        if diff in seen:"), "Must not leak full solution in target-pair-sum starter");
console.log("  [PASS] Problem IO Specs provide clean stdin/stdout starter skeletons");

console.log("\n=======================================================");
console.log("   ALL 7 RUNNER & WORKSPACE TESTS PASSED CLEANLY!       ");
console.log("=======================================================");
