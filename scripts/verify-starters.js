const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const ts = require("typescript");

function loadDotEnvSilent(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function loadTsModule(relPath) {
  const fullPath = path.join(process.cwd(), relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const js = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const customRequire = (id) => {
    if (id === "server-only") return {};
    if (id.startsWith("@/")) {
      const target = id.slice(2);
      if (target.endsWith(".json")) return require(path.join(process.cwd(), target));
      for (const cand of [target + ".ts", target + "/index.ts"]) {
        if (fs.existsSync(path.join(process.cwd(), cand))) return loadTsModule(cand);
      }
    }
    if (id.startsWith("./") || id.startsWith("../")) {
      const joined = path.join(path.dirname(relPath), id);
      if (joined.endsWith(".json")) return require(path.join(process.cwd(), joined));
      for (const cand of [joined + ".ts", joined + "/index.ts"]) {
        if (fs.existsSync(path.join(process.cwd(), cand))) return loadTsModule(cand);
      }
    }
    return require(id);
  };
  new Function("require", "module", "exports", js)(customRequire, mod, mod.exports);
  return mod.exports;
}

const { PROBLEM_IO_SPECS, compareTokens } = loadTsModule("data/problems/ioSpecs.ts");
const { SERVER_TEST_SUITES } = loadTsModule("data/problems/serverTests.ts");
const { REFERENCE_SOLUTIONS, REFERENCE_SLOTS } = loadTsModule("scripts/referenceSolutions.ts");
const { getStarterCode } = loadTsModule("lib/codeTemplates.ts");
const { getStarterParts, assembleFullCode } = loadTsModule("lib/templateModel.ts");
const { STRUCTURED_IO_LANGUAGES } = loadTsModule("lib/runners/structuredTemplates.ts");
const { ALL_CANDIDATE_LANGUAGES, ENABLED_LANGUAGES } = loadTsModule("lib/runners/languages.config.ts");
const { premierProblems, problems } = loadTsModule("data/problems/index.ts");

const tsRunnerSrc = fs.readFileSync(path.join(process.cwd(), "lib/runners/typescriptRunner.ts"), "utf8");
const stripMatch = tsRunnerSrc.match(/function stripTypeScriptTypes[\s\S]*?\n\}/);
const stripJs = stripMatch
  ? ts.transpileModule(stripMatch[0], { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText
  : "";
const stripTypeScriptTypes = stripJs
  ? new Function(`${stripJs}; return stripTypeScriptTypes;`)()
  : (s) => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;

function findBinary(candidates) {
  for (const bin of candidates) {
    try {
      execFileSync(bin, ["--version"], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
      return bin;
    } catch {}
  }
  return null;
}

function runPythonStdin(pythonBin, code, stdinText) {
  try {
    const out = execFileSync(pythonBin, ["-c", code], {
      input: stdinText,
      encoding: "utf8",
      timeout: 3000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return { ok: true, stdout: out };
  } catch (err) {
    return { ok: false, error: (err.stderr && err.stderr.toString()) || err.message };
  }
}

function runJsStdin(code, stdinText) {
  const logs = [];
  try {
    const fakeFs = { readFileSync: () => stdinText };
    const fakeConsole = {
      log: (...args) =>
        logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")),
    };
    const fn = new Function(
      "require",
      "process",
      "console",
      code + "; return { solve: typeof solve === 'function' ? solve : null };"
    );
    const scope = fn(
      (m) => (m === "fs" ? fakeFs : {}),
      { stdin: { read: () => stdinText } },
      fakeConsole
    );
    if (scope.solve && logs.length === 0) scope.solve();
    return { ok: true, stdout: logs.join("\n") };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

function compileAndRunCOrCpp(compilerBin, ext, code, tests, tolerance) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cf-verify-"));
  const srcPath = path.join(tmpDir, `solution.${ext}`);
  const binPath = path.join(tmpDir, process.platform === "win32" ? "sol.exe" : "sol");
  try {
    fs.writeFileSync(srcPath, code, "utf8");
    const flags = ext === "cpp" ? ["-std=c++17", "-O2", srcPath, "-o", binPath] : ["-O2", srcPath, "-o", binPath];
    execFileSync(compilerBin, flags, { encoding: "utf8", timeout: 10000, stdio: ["pipe", "pipe", "pipe"] });

    let passedCount = 0;
    for (const tc of tests) {
      const stdout = execFileSync(binPath, [], {
        input: tc.input,
        encoding: "utf8",
        timeout: 3000,
        stdio: ["pipe", "pipe", "pipe"],
      });
      if (compareTokens(stdout, tc.expectedOutput, tolerance)) {
        passedCount++;
      }
    }
    return { ok: true, passedCount, totalTests: tests.length };
  } catch (err) {
    const msg = (err.stderr && err.stderr.toString()) || err.message || "compile/run failed";
    return { ok: false, error: msg.slice(0, 120), passedCount: 0, totalTests: tests.length };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}

function stripCommentsAndHeaders(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/#.*$/gm, " ")
    .replace(/"""[\s\S]*?"""/g, " ")
    .replace(/^--.*$/gm, " ")
    .replace(/^import\s+.*$/gm, " ")
    .replace(/^using\s+.*$/gm, " ")
    .replace(/^declare\s+.*$/gm, " ");
}

const KEYWORDS = new Set([
  "def", "return", "if", "else", "elif", "for", "while", "in", "not", "and", "or",
  "pass", "import", "from", "as", "class", "function", "const", "let", "var",
  "int", "void", "bool", "boolean", "string", "String", "vector", "public", "static",
  "new", "true", "false", "null", "None", "True", "False", "char", "sizeof", "malloc", "free",
  "stdin", "sys", "read", "split", "print", "console", "log", "cout", "cin", "printf", "scanf",
  "System", "out", "println", "Scanner", "fs", "readFileSync", "main", "solve", "compute_answer",
  "computeAnswer", "ComputeAnswer", "result", "tokens", "count", "i", "r", "c", "pos", "fn", "func",
  "end", "sub", "local", "module", "where", "do",
]);

function tokenizeNormalized(code) {
  const cleaned = stripCommentsAndHeaders(code);
  const raw = cleaned.match(/[A-Za-z_][A-Za-z0-9_]*|\d+|==|!=|<=|>=|&&|\|\||->|[{}()[\];,.+\-*/%<>:=!]/g) || [];
  return raw.map((t) => {
    if (/^\d+$/.test(t)) return "NUM";
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(t)) {
      return KEYWORDS.has(t) ? t : "ID";
    }
    return t;
  });
}

function tokenSimilarity(aCode, bCode) {
  const a = tokenizeNormalized(aCode);
  const b = tokenizeNormalized(bCode);
  if (a.length < 3 || b.length < 3) return 0;

  const bigramsA = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a[i] + " " + a[i + 1];
    bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
  }
  const bigramsB = new Map();
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b[i] + " " + b[i + 1];
    bigramsB.set(bg, (bigramsB.get(bg) || 0) + 1);
  }

  let overlap = 0;
  for (const [bg, countA] of bigramsA.entries()) {
    const countB = bigramsB.get(bg) || 0;
    overlap += Math.min(countA, countB);
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

function validateStructuralParts(parts, lang) {
  if (!parts || parts.head.length === 0 || parts.tail.length === 0) {
    return "missing head/tail";
  }
  if (assembleFullCode(parts.head, parts.slot, parts.tail) !== parts.fullCode) {
    return "concat mismatch";
  }
  if (!parts.slot.includes("Write your solution here")) {
    return "missing slot marker";
  }
  const cleanWrapper = stripCommentsAndHeaders(parts.head + "\n" + parts.tail);
  if (/\b(unordered_map|unordered_set|HashMap|HashSet|defaultdict|sort)\b/.test(cleanWrapper)) {
    return "algo leak in wrapper";
  }
  if (lang === "go") {
    if (parts.head.includes('"strconv"') && !parts.tail.includes("strconv.")) return "unused go strconv";
    if (parts.head.includes('"strings"') && !parts.tail.includes("strings.")) return "unused go strings";
  }
  return null;
}

const GLOBAL_FORBIDDEN_IDENTIFIERS = [
  "unordered_map", "unordered_set", "HashMap", "HashSet", "defaultdict",
  "two_sum_optimal", "complement", "max_so_far", "maxSoFar",
  "min_price", "minPrice", "max_profit", "maxProfit", "max_area", "maxArea",
  "expected_sum", "filtered", "kadane",
];

const PROBLEM_FORBIDDEN_IDENTIFIERS = {
  "target-pair-sum": ["seen", "diff", "complement"],
  "palindrome-sentence": ["filtered", "isalnum", "iswalnum"],
  "valid-delimiter-pairs": ["stack", "pairs", "opening"],
  "maximum-contiguous-gain": ["max_so_far", "maxSoFar", "curr"],
  "condense-sorted-arrays": ["merged"],
  "fizz-buzz-matrix": ["FizzBuzz"],
  "frequency-anagrams": ["sorted", "sort"],
  "binary-interval-search": ["mid"],
  "longest-unique-substring": ["seen", "max_len", "maxLen"],
  "vowel-consonant-flip": ["vowels", "isVowel"],
  "rotate-array-k-steps": ["reverse"],
  "container-water-reservoir": ["max_area", "maxArea", "area"],
  "missing-token-sequence": ["expected_sum", "expectedSum", "actualSum"],
  "compress-char-runs": ["char_count", "streak"],
  "spiral-matrix-walk": ["top", "bottom"],
  "coin-denominations-ways": ["dp", "INF"],
  "climb-stair-ways": ["ways"],
  "group-shifted-anagrams": ["groups", "sizes"],
  "linked-cycle-detection": ["visited", "slow", "fast"],
  "stock-buy-sell-timing": ["min_price", "minPrice", "max_profit", "maxProfit"],
};

async function runCloudJudge(code, langConfig, tests, envCfg) {
  const endpoint = (envCfg.apiUrl || "https://ce.judge0.com").replace(/\/+$/, "");
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (envCfg.apiKey) headers[envCfg.authHeader] = envCfg.apiKey;
  if (envCfg.apiHost) headers["X-RapidAPI-Host"] = envCfg.apiHost;

  let anyError = false;
  let passedCount = 0;

  for (const tc of tests) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${endpoint}/submissions?base64_encoded=false&wait=true`, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          source_code: code,
          language_id: langConfig.providerLanguageId,
          stdin: tc.input,
        }),
      });
      clearTimeout(timer);
      if (!res.ok) return { skipped: true, reason: `HTTP ${res.status}` };
      const data = await res.json();
      const statusId = data?.status?.id;
      if (statusId === 6 || statusId >= 7) { anyError = true; break; }
      if (compareTokens(data.stdout || "", tc.expectedOutput)) passedCount++;
    } catch (e) {
      clearTimeout(timer);
      return { skipped: true, reason: e.name || "network unavailable" };
    }
  }
  return {
    skipped: false,
    compiledAndRan: !anyError,
    accepted: !anyError && passedCount === tests.length,
    passedCount,
    totalTests: tests.length,
  };
}

async function main() {
  const dotEnv = loadDotEnvSilent(path.join(process.cwd(), ".env.local"));
  const apiKey = (process.env.CODE_API_KEY || dotEnv.CODE_API_KEY || "").trim();
  const apiUrl = (process.env.CODE_API_URL || dotEnv.CODE_API_URL || "").trim();
  const apiHost = (process.env.CODE_API_HOST || dotEnv.CODE_API_HOST || "").trim();
  const authHeader =
    process.env.CODE_API_AUTH_HEADER ||
    dotEnv.CODE_API_AUTH_HEADER ||
    (apiHost ? "X-RapidAPI-Key" : "X-Auth-Token");

  const hasCloudKey = Boolean(apiKey);
  const pythonBin = findBinary(["python", "python3"]);
  const gppBin = findBinary(["g++", "C:\\MinGW\\bin\\g++.exe"]);
  const gccBin = findBinary(["gcc", "C:\\MinGW\\bin\\gcc.exe"]);

  console.log("========================================================================================================");
  console.log("  CodeForge Three-Part Starter & Solution Slot Verification Suite (npm run verify:starters)");
  console.log("========================================================================================================");
  console.log(
    `Python3: ${pythonBin ? "READY" : "MISSING"} | Node: READY | g++: ${gppBin ? "READY" : "MISSING"} | gcc: ${
      gccBin ? "READY" : "MISSING"
    } | Cloud Judge Key: ${hasCloudKey ? "CONFIGURED" : "MISSING"}\n`
  );

  // Determine enabled structured languages on IO-spec problems (Tier 1 + Tier 2 enabled; Tier 3 disabled for IO-spec)
  const enabledStructuredLangs = [
    "python3",
    "python",
    ...ENABLED_LANGUAGES.filter((l) => l.key !== "python3" && STRUCTURED_IO_LANGUAGES.has(l.key)).map((l) => l.key),
  ];
  const disabledExperimental = ENABLED_LANGUAGES.filter((l) => l.supportsStructuredIo === false).map((l) => l.key);

  const enabledMap = new Map(ALL_CANDIDATE_LANGUAGES.map((l) => [l.key, l]));
  const ioSlugs = Object.keys(PROBLEM_IO_SPECS);

  const rows = [];
  const notExecutedLanguages = new Set();
  let failures = 0;
  let slotRefFailures = 0;

  for (const slug of ioSlugs) {
    const spec = PROBLEM_IO_SPECS[slug];
    const hidden = SERVER_TEST_SUITES[slug] || [];
    const fullTests = [...spec.tests, ...hidden];
    const probObj = premierProblems.find((p) => p.slug === slug) || { slug, title: slug, functionName: "solve", starterCode: {} };

    for (const lang of enabledStructuredLangs) {
      const parts = getStarterParts(probObj, lang);
      const starter = parts.fullCode;
      const ref = REFERENCE_SOLUTIONS[slug]?.[lang] || REFERENCE_SOLUTIONS[slug]?.python3 || "";

      const structErr = validateStructuralParts(parts, lang);
      const structPass = structErr === null;

      const sim = ref ? tokenSimilarity(parts.slot, ref) : 0;
      const simPass = sim < 0.50;

      const cleanStarterForIdent = stripCommentsAndHeaders(starter);
      const forbidden = [...GLOBAL_FORBIDDEN_IDENTIFIERS, ...(PROBLEM_FORBIDDEN_IDENTIFIERS[slug] || [])];
      const leakedTokens = forbidden.filter((tok) => new RegExp(`\\b${tok}\\b`).test(cleanStarterForIdent));
      const identPass = leakedTokens.length === 0;

      let starterVerdict = "SKIP";
      let starterPass = true;
      let solVerdict = "-";
      let solPass = true;

      if (lang === "python3" || lang === "python") {
        if (!pythonBin) {
          starterVerdict = "SKIP (no python)";
          notExecutedLanguages.add(lang);
        } else {
          let ok = true, passed = 0;
          for (const tc of fullTests) {
            const res = runPythonStdin(pythonBin, starter, tc.input);
            if (!res.ok) { ok = false; starterVerdict = `ERR: ${res.error.slice(0, 22)}`; break; }
            if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) passed++;
          }
          if (ok) {
            starterPass = passed < fullTests.length;
            starterVerdict = starterPass ? `WA (${passed}/${fullTests.length})` : `ACCEPTED (${passed}/${fullTests.length})`;
          } else {
            starterPass = false;
          }

          if (lang === "python3" && REFERENCE_SLOTS[slug]?.python3) {
            const solvedDoc = assembleFullCode(parts.head, REFERENCE_SLOTS[slug].python3, parts.tail);
            let sOk = true, sPassed = 0;
            for (const tc of fullTests) {
              const res = runPythonStdin(pythonBin, solvedDoc, tc.input);
              if (!res.ok) { sOk = false; solVerdict = `ERR: ${res.error.slice(0, 22)}`; break; }
              if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) sPassed++;
            }
            solPass = sOk && sPassed === fullTests.length;
            if (!solPass) { slotRefFailures++; solVerdict = `FAIL (${sPassed}/${fullTests.length})`; }
            else solVerdict = `AC (${sPassed}/${fullTests.length})`;
          }
        }
      } else if (lang === "javascript" || lang === "typescript") {
        const execCode = lang === "typescript" ? stripTypeScriptTypes(starter) : starter;
        let ok = true, passed = 0;
        for (const tc of fullTests) {
          const res = runJsStdin(execCode, tc.input);
          if (!res.ok) { ok = false; starterVerdict = `ERR: ${res.error.slice(0, 22)}`; break; }
          if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) passed++;
        }
        if (ok) {
          starterPass = passed < fullTests.length;
          starterVerdict = starterPass ? `WA (${passed}/${fullTests.length})` : `ACCEPTED (${passed}/${fullTests.length})`;
        } else {
          starterPass = false;
        }

        const slotSol = REFERENCE_SLOTS[slug]?.[lang];
        if (slotSol) {
          const rawSolved = assembleFullCode(parts.head, slotSol, parts.tail);
          const execSolved = lang === "typescript" ? stripTypeScriptTypes(rawSolved) : rawSolved;
          let sOk = true, sPassed = 0;
          for (const tc of fullTests) {
            const res = runJsStdin(execSolved, tc.input);
            if (!res.ok) { sOk = false; solVerdict = `ERR: ${res.error.slice(0, 22)}`; break; }
            if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) sPassed++;
          }
          solPass = sOk && sPassed === fullTests.length;
          if (!solPass) { slotRefFailures++; solVerdict = `FAIL (${sPassed}/${fullTests.length})`; }
          else solVerdict = `AC (${sPassed}/${fullTests.length})`;
        }
      } else if (lang === "cpp" || lang === "c") {
        const compiler = lang === "cpp" ? gppBin : gccBin;
        if (!compiler) {
          starterVerdict = "SKIP (no compiler)";
          notExecutedLanguages.add(lang);
        } else {
          const runRes = compileAndRunCOrCpp(compiler, lang, starter, fullTests, spec.numericTolerance);
          if (!runRes.ok) {
            starterPass = false;
            starterVerdict = `ERR: ${runRes.error.slice(0, 22)}`;
          } else {
            starterPass = runRes.passedCount < runRes.totalTests;
            starterVerdict = starterPass
              ? `WA (${runRes.passedCount}/${runRes.totalTests})`
              : `ACCEPTED (${runRes.passedCount}/${runRes.totalTests})`;
          }

          const slotSol = REFERENCE_SLOTS[slug]?.[lang];
          if (slotSol) {
            const solvedDoc = assembleFullCode(parts.head, slotSol, parts.tail);
            const sRes = compileAndRunCOrCpp(compiler, lang, solvedDoc, fullTests, spec.numericTolerance);
            solPass = sRes.ok && sRes.passedCount === sRes.totalTests;
            if (!solPass) {
              slotRefFailures++;
              solVerdict = sRes.ok ? `FAIL (${sRes.passedCount}/${sRes.totalTests})` : `ERR: ${sRes.error.slice(0, 20)}`;
            } else {
              solVerdict = `AC (${sRes.passedCount}/${sRes.totalTests})`;
            }
          }
        }
      } else {
        if (!hasCloudKey) {
          starterVerdict = "SKIP (no judge key)";
          notExecutedLanguages.add(lang);
        } else {
          const cloudRes = await runCloudJudge(starter, enabledMap.get(lang), spec.tests, {
            apiUrl, apiKey, apiHost, authHeader,
          });
          if (cloudRes.skipped) {
            starterVerdict = `SKIP (${cloudRes.reason})`;
            notExecutedLanguages.add(lang);
          } else if (!cloudRes.compiledAndRan) {
            starterPass = false;
            starterVerdict = "COMPILE/RUNTIME ERR";
          } else if (cloudRes.accepted) {
            starterPass = false;
            starterVerdict = `ACCEPTED (${cloudRes.passedCount}/${cloudRes.totalTests})`;
          } else {
            starterPass = true;
            starterVerdict = `WA (${cloudRes.passedCount}/${cloudRes.totalTests})`;
          }
        }
      }

      const overallPass = structPass && simPass && identPass && starterPass && solPass;
      if (!overallPass) failures++;

      rows.push({
        slug,
        lang,
        starterVerdict,
        solVerdict,
        sim: sim.toFixed(2),
        ident: !structPass ? structErr : identPass ? "OK" : `LEAK(${leakedTokens.join(",")})`,
        status: overallPass ? "PASS" : "FAIL",
      });
    }
  }

  let catalogChecked = 0;
  let catalogLeaks = 0;
  for (const p of problems) {
    catalogChecked++;
    for (const lang of ["javascript", "python3"]) {
      const code = stripCommentsAndHeaders(getStarterCode(p, lang));
      if (GLOBAL_FORBIDDEN_IDENTIFIERS.some((tok) => new RegExp(`\\b${tok}\\b`).test(code))) {
        catalogLeaks++;
      }
    }
  }

  console.log(
    "Problem".padEnd(28) +
      "Lang".padEnd(13) +
      "Untouched".padEnd(20) +
      "SolvedSlot".padEnd(13) +
      "Sim".padEnd(7) +
      "Struct/Ident".padEnd(16) +
      "Status"
  );
  console.log("-".repeat(104));
  for (const r of rows) {
    console.log(
      r.slug.padEnd(28) +
        r.lang.padEnd(13) +
        r.starterVerdict.padEnd(20) +
        r.solVerdict.padEnd(13) +
        r.sim.padEnd(7) +
        r.ident.padEnd(16) +
        r.status
    );
  }
  console.log("-".repeat(104));
  console.log(`Catalog Problems Checked (JS + Python3): ${catalogChecked} problems, leaks found: ${catalogLeaks}`);
  console.log(`Disabled on IO-Spec Stub Problems (Tier 3 experimental): ${disabledExperimental.join(", ")}`);
  if (notExecutedLanguages.size > 0) {
    console.log(`Remote-only languages skipped execution (checks structural/sim/ident passed): ${Array.from(notExecutedLanguages).join(", ")}`);
  }

  if (failures > 0 || catalogLeaks > 0 || slotRefFailures > 0) {
    console.error(`\nFAILED: ${failures} starter/slot failures, ${catalogLeaks} catalog leaks, ${slotRefFailures} slot ref failures`);
    process.exit(1);
  }

  console.log(`\nALL ${rows.length} THREE-PART STARTERS VERIFIED CLEANLY!`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
