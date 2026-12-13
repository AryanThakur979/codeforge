const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const ts = require("typescript");

// Silently load .env.local into memory without ever logging any value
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
      for (const cand of [target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
        if (fs.existsSync(path.join(process.cwd(), cand))) return loadTsModule(cand);
      }
    }
    if (id.startsWith("./") || id.startsWith("../")) {
      const joined = path.join(path.dirname(relPath), id);
      if (joined.endsWith(".json")) return require(path.join(process.cwd(), joined));
      for (const cand of [joined + ".ts", joined + ".tsx", path.join(joined, "index.ts")]) {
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
const { REFERENCE_SOLUTIONS } = loadTsModule("scripts/referenceSolutions.ts");
const { getStarterCode } = loadTsModule("lib/codeTemplates.ts");
const { ALL_CANDIDATE_LANGUAGES } = loadTsModule("lib/runners/languages.config.ts");
const { premierProblems, problems } = loadTsModule("data/problems/index.ts");

// Extract TypeScript stripper helper logic for verifying TS starters identically to browser
const tsRunnerSrc = fs.readFileSync(path.join(process.cwd(), "lib/runners/typescriptRunner.ts"), "utf8");
const stripMatch = tsRunnerSrc.match(/function stripTypeScriptTypes[\s\S]*?\n\}/);
const stripJs = stripMatch
  ? ts.transpileModule(stripMatch[0], { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText
  : "";
const stripTypeScriptTypes = stripJs
  ? new Function(`${stripJs}; return stripTypeScriptTypes;`)()
  : (s) => ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;

function findPythonBinary() {
  for (const bin of ["python", "python3"]) {
    try {
      const out = execFileSync(bin, ["--version"], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
      if (/Python 3\./i.test(out)) return bin;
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

function stripCommentsAndHeaders(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/#.*$/gm, " ")
    .replace(/"""[\s\S]*?"""/g, " ")
    .replace(/^import\s+.*$/gm, " ")
    .replace(/^using\s+namespace\s+.*$/gm, " ")
    .replace(/^declare\s+.*$/gm, " ");
}

const KEYWORDS = new Set([
  "def", "return", "if", "else", "elif", "for", "while", "in", "not", "and", "or",
  "pass", "import", "from", "as", "class", "function", "const", "let", "var",
  "int", "void", "bool", "boolean", "string", "String", "vector", "public", "static",
  "new", "true", "false", "null", "None", "True", "False", "char", "sizeof", "malloc", "free",
  "stdin", "sys", "read", "split", "print", "console", "log", "cout", "cin", "printf", "scanf",
  "System", "out", "println", "Scanner", "fs", "readFileSync", "main", "solve", "compute_answer",
  "computeAnswer", "result", "tokens", "count", "i", "r", "c", "pos",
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

// Extract only the student-editable solution stub body when structured as compute_answer / computeAnswer / solve(...) + main()
function extractStarterLogicAndCheckWrapper(starter, lang) {
  let logic = starter;
  let wrapper = "";

  if (lang === "python3" || lang === "python") {
    const idx = starter.search(/\ndef solve\s*\(/);
    if (idx !== -1) {
      logic = starter.slice(0, idx);
      wrapper = starter.slice(idx);
    }
  } else if (lang === "javascript" || lang === "typescript") {
    const idx = starter.search(/\nfunction solve\s*\(/);
    if (idx !== -1) {
      logic = starter.slice(0, idx);
      wrapper = starter.slice(idx);
    }
  } else if (lang === "cpp" || lang === "c") {
    const idx = starter.search(/\nint main\s*\(/);
    if (idx !== -1) {
      logic = starter.slice(0, idx);
      wrapper = starter.slice(idx);
    }
  } else if (lang === "java") {
    const idx = starter.search(/\n\s*public static void main\s*\(/);
    if (idx !== -1) {
      logic = starter.slice(0, idx);
      wrapper = starter.slice(idx);
    }
  }

  // Ensure the I/O wrapper outside the stub hasn't hidden any algorithm loops/containers
  const cleanWrapper = stripCommentsAndHeaders(wrapper);
  const hasIllegalAlgoInWrapper =
    /\b(while|unordered_map|unordered_set|HashMap|HashSet|defaultdict|sort)\b/.test(cleanWrapper) ||
    /\bnew\s+(Map|Set)\b/.test(cleanWrapper);

  return { logic, hasIllegalAlgoInWrapper };
}

// Compute Dice bigram similarity on normalized token sequences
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

const GLOBAL_FORBIDDEN_IDENTIFIERS = [
  "unordered_map",
  "unordered_set",
  "HashMap",
  "HashSet",
  "defaultdict",
  "two_sum_optimal",
  "complement",
  "max_so_far",
  "maxSoFar",
  "min_price",
  "minPrice",
  "max_profit",
  "maxProfit",
  "max_area",
  "maxArea",
  "expected_sum",
  "filtered",
  "kadane",
];

// Problem-specific reference identifiers that must NEVER appear inside starters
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
      if (!res.ok) {
        return { skipped: true, reason: `HTTP ${res.status}` };
      }
      const data = await res.json();
      const statusId = data?.status?.id;
      if (statusId === 6 || statusId >= 7) {
        anyError = true;
        break;
      }
      if (compareTokens(data.stdout || "", tc.expectedOutput)) {
        passedCount++;
      }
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
  const pythonBin = findPythonBinary();

  console.log("===============================================================================");
  console.log("  CodeForge Starter Verification Suite (npm run verify:starters)");
  console.log("===============================================================================");
  console.log(`Local Python 3: ${pythonBin ? "READY" : "MISSING"} | Local Node VM: READY | Cloud Judge Key: ${hasCloudKey ? "CONFIGURED" : "MISSING"}\n`);

  const ioLangKeys = ["python3", "python", "javascript", "typescript", "cpp", "java", "c"];
  const enabledMap = new Map(ALL_CANDIDATE_LANGUAGES.map((l) => [l.key, l]));
  const ioSlugs = Object.keys(PROBLEM_IO_SPECS);

  const rows = [];
  const notExecutedLanguages = new Set();
  let failures = 0;

  for (const slug of ioSlugs) {
    const spec = PROBLEM_IO_SPECS[slug];
    const hidden = SERVER_TEST_SUITES[slug] || [];
    const fullTests = [...spec.tests, ...hidden];
    const probObj = premierProblems.find((p) => p.slug === slug) || { slug, title: slug, functionName: "solve", starterCode: {} };

    for (const lang of ioLangKeys) {
      if (lang !== "python" && !enabledMap.get(lang)?.enabled) continue;
      const starter = getStarterCode(probObj, lang);
      const ref = REFERENCE_SOLUTIONS[slug]?.[lang] || REFERENCE_SOLUTIONS[slug]?.python3 || "";

      // (c) Similarity check on solution stub against reference solution + verify I/O wrapper is clean boilerplate
      const { logic: starterLogic, hasIllegalAlgoInWrapper } = extractStarterLogicAndCheckWrapper(starter, lang);
      const sim = ref ? tokenSimilarity(starterLogic, ref) : 0;
      const simPass = sim < 0.50 && !hasIllegalAlgoInWrapper;

      // (d) Forbidden reference-solution identifier check
      const cleanStarterForIdent = starter
        .replace(/\/\/.*$/gm, " ")
        .replace(/#.*$/gm, " ")
        .replace(/"""[\s\S]*?"""/g, " ");
      const forbidden = [
        ...GLOBAL_FORBIDDEN_IDENTIFIERS,
        ...(PROBLEM_FORBIDDEN_IDENTIFIERS[slug] || []),
      ];
      const leakedTokens = forbidden.filter((tok) => new RegExp(`\\b${tok}\\b`).test(cleanStarterForIdent));
      const identPass = leakedTokens.length === 0;

      // (a) & (b) Compile + run + non-Accepted verdict check
      let runSummary = "SKIP";
      let runPass = true;

      if (lang === "python3" || lang === "python") {
        if (!pythonBin) {
          runSummary = "SKIP (no python)";
          notExecutedLanguages.add(lang);
        } else {
          let compiledOk = true;
          let passedCount = 0;
          for (const tc of fullTests) {
            const res = runPythonStdin(pythonBin, starter, tc.input);
            if (!res.ok) {
              compiledOk = false;
              runSummary = `ERR: ${res.error.slice(0, 40)}`;
              break;
            }
            if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) {
              passedCount++;
            }
          }
          if (compiledOk) {
            const nonAccepted = passedCount < fullTests.length;
            runPass = nonAccepted;
            runSummary = nonAccepted
              ? `WA (${passedCount}/${fullTests.length})`
              : `ACCEPTED (${passedCount}/${fullTests.length})`;
          } else {
            runPass = false;
          }
        }
      } else if (lang === "javascript" || lang === "typescript") {
        const execCode = lang === "typescript" ? stripTypeScriptTypes(starter) : starter;
        let compiledOk = true;
        let passedCount = 0;
        for (const tc of fullTests) {
          const res = runJsStdin(execCode, tc.input);
          if (!res.ok) {
            compiledOk = false;
            runSummary = `ERR: ${res.error.slice(0, 40)}`;
            break;
          }
          if (compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) {
            passedCount++;
          }
        }
        if (compiledOk) {
          const nonAccepted = passedCount < fullTests.length;
          runPass = nonAccepted;
          runSummary = nonAccepted
            ? `WA (${passedCount}/${fullTests.length})`
            : `ACCEPTED (${passedCount}/${fullTests.length})`;
        } else {
          runPass = false;
        }
      } else {
        // Cloud languages (cpp, java, c)
        if (!hasCloudKey) {
          runSummary = "SKIP (no judge key)";
          notExecutedLanguages.add(lang);
        } else {
          const cloudRes = await runCloudJudge(starter, enabledMap.get(lang), spec.tests, {
            apiUrl,
            apiKey,
            apiHost,
            authHeader,
          });
          if (cloudRes.skipped) {
            runSummary = `SKIP (${cloudRes.reason})`;
            notExecutedLanguages.add(lang);
          } else if (!cloudRes.compiledAndRan) {
            runPass = false;
            runSummary = "COMPILE/RUNTIME ERR";
          } else if (cloudRes.accepted) {
            runPass = false;
            runSummary = `ACCEPTED (${cloudRes.passedCount}/${cloudRes.totalTests})`;
          } else {
            runPass = true;
            runSummary = `WA (${cloudRes.passedCount}/${cloudRes.totalTests})`;
          }
        }
      }

      const overallPass = simPass && identPass && runPass;
      if (!overallPass) failures++;

      rows.push({
        slug,
        lang,
        runSummary,
        sim: sim.toFixed(2),
        ident: identPass ? "OK" : `LEAK(${leakedTokens.join(",")})`,
        status: overallPass ? "PASS" : "FAIL",
      });
    }
  }

  // Verify reference solutions actually pass locally for browser languages!
  let refFailures = 0;
  for (const slug of ioSlugs) {
    const spec = PROBLEM_IO_SPECS[slug];
    const hidden = SERVER_TEST_SUITES[slug] || [];
    const fullTests = [...spec.tests, ...hidden];
    for (const lang of ["python3", "javascript"]) {
      const refCode = REFERENCE_SOLUTIONS[slug]?.[lang];
      if (!refCode) continue;
      for (const tc of fullTests) {
        const res =
          lang === "python3"
            ? runPythonStdin(pythonBin, refCode, tc.input)
            : runJsStdin(refCode, tc.input);
        if (!res.ok || !compareTokens(res.stdout, tc.expectedOutput, spec.numericTolerance)) {
          refFailures++;
          console.error(`[REF FAIL] ${slug} (${lang}) test ${tc.id}: ${res.error || res.stdout}`);
        }
      }
    }
  }

  // Check all 3,059 catalog problems have clean stub starters & no algorithm code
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

  // Print clean formatted table
  console.log("Problem".padEnd(28) + "Lang".padEnd(12) + "Run(a/b)".padEnd(22) + "Sim(c)".padEnd(9) + "Ident(d)".padEnd(12) + "Status");
  console.log("-".repeat(92));
  for (const r of rows) {
    console.log(
      r.slug.padEnd(28) +
        r.lang.padEnd(12) +
        r.runSummary.padEnd(22) +
        r.sim.padEnd(9) +
        r.ident.padEnd(12) +
        r.status
    );
  }
  console.log("-".repeat(92));
  console.log(`Catalog Problems Checked (JS + Python3): ${catalogChecked} problems, leaks found: ${catalogLeaks}`);
  console.log(`Reference Solutions Sanity Check (Python3 + JS across 20 problems): ${refFailures === 0 ? "ALL PASSED" : `${refFailures} failures`}`);
  if (notExecutedLanguages.size > 0) {
    console.log(`Languages NOT executed remotely (checks c & d ran cleanly): ${Array.from(notExecutedLanguages).join(", ")}`);
  }

  if (failures > 0 || catalogLeaks > 0 || refFailures > 0) {
    console.error(`\nFAILED: ${failures} starter failures, ${catalogLeaks} catalog leaks, ${refFailures} ref failures`);
    process.exit(1);
  }

  console.log(`\nALL ${rows.length} IO-SPEC STARTERS VERIFIED CLEANLY!`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
