const fs = require("fs");
const path = require("path");
const assert = require("assert");
const ts = require("typescript");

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
    if (id.startsWith("@/")) {
      const target = id.replace("@/", "");
      if (target.endsWith(".json")) {
        return require(path.join(process.cwd(), target));
      }
      for (const cand of [target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
        if (fs.existsSync(path.join(process.cwd(), cand))) return loadTsModule(cand);
      }
    }
    if (id.startsWith("./") || id.startsWith("../")) {
      const joined = path.join(path.dirname(relPath), id);
      for (const cand of [joined + ".ts", joined + ".tsx", path.join(joined, "index.ts")]) {
        if (fs.existsSync(path.join(process.cwd(), cand))) return loadTsModule(cand);
      }
    }
    return require(id);
  };
  new Function("require", "module", "exports", js)(customRequire, mod, mod.exports);
  return mod.exports;
}

console.log("=======================================================");
console.log("   CodeForge Progress Sync & Security Test Suite       ");
console.log("=======================================================\n");

const {
  PutProgressPayloadSchema,
  toSyncedProgressPayload,
  createEmptySyncedProgress,
} = loadTsModule("lib/progress/schema.ts");
const { mergeProgressDocuments, hasMeaningfulProgress } = loadTsModule("lib/progress/merge.ts");
const { getProgressStorageKey, GUEST_STORAGE_KEY, RemoteProgressStore } = loadTsModule(
  "lib/progress/store.ts"
);

// 1. Privacy stripping & Zod validation
console.log("1. Testing Zod Schema & Code-Draft Privacy Stripping...");
const dirtyInput = {
  solvedProblems: {
    "target-pair-sum": {
      slug: "target-pair-sum",
      solvedAt: "2026-12-01T10:00:00.000Z",
      language: "python3",
      runtime: 12,
    },
  },
  attemptsBySlug: { "target-pair-sum": 3 },
  activityDays: { "2026-12-01": 4 },
  submissions: [
    {
      id: "sub-1",
      problemSlug: "target-pair-sum",
      problemTitle: "Target Pair Sum",
      language: "python3",
      status: "passed",
      runtime: 12,
      timestamp: "2026-12-01T10:00:00.000Z",
      code: "SECRET_USER_SOLUTION_SHOULD_NOT_SYNC",
    },
  ],
  userCodeDrafts: { "target-pair-sum": { python3: "print('draft')" } },
  testHistory: [],
  hintUsage: { "target-pair-sum": 2 },
  settings: { theme: "dark", updatedAt: "2026-12-01T10:05:00.000Z" },
};

const cleanPayload = toSyncedProgressPayload(dirtyInput);
assert.strictEqual("userCodeDrafts" in cleanPayload, false, "Drafts must never appear in synced doc");
assert.strictEqual("code" in cleanPayload.submissions[0], false, "Submission code must be stripped");

const validParse = PutProgressPayloadSchema.safeParse({ baseVersion: 0, data: cleanPayload });
assert.strictEqual(validParse.success, true, "Cleaned doc must satisfy strict Zod schema");

const badParse = PutProgressPayloadSchema.safeParse({
  baseVersion: 0,
  data: { ...cleanPayload, userCodeDrafts: {} },
});
assert.strictEqual(badParse.success, false, "Strict Zod schema must reject unknown fields");
console.log("  [PASS] Privacy stripping & strict Zod validation verified.");

// 2. Deterministic lossless merge
console.log("\n2. Testing Deterministic Lossless Progress Merge...");
const docA = toSyncedProgressPayload({
  solvedProblems: {
    "target-pair-sum": {
      slug: "target-pair-sum",
      solvedAt: "2026-12-02T10:00:00.000Z",
      language: "javascript",
      runtime: 20,
      attempts: 2,
    },
  },
  attemptsBySlug: { "target-pair-sum": 2, "palindrome-sentence": 1 },
  activityDays: { "2026-12-01": 2, "2026-12-02": 5 },
  submissions: [
    {
      id: "s-a",
      problemSlug: "target-pair-sum",
      problemTitle: "Target Pair Sum",
      language: "javascript",
      status: "passed",
      runtime: 20,
      timestamp: "2026-12-02T10:00:00.000Z",
    },
  ],
  testHistory: [
    {
      id: "t-1",
      mode: "quiz",
      title: "DSA Quiz",
      topics: ["DSA"],
      difficulty: "Easy",
      score: 4,
      maxScore: 5,
      accuracy: 80,
      correctCount: 4,
      totalCount: 5,
      durationSeconds: 120,
      date: "2026-12-01T12:00:00.000Z",
    },
  ],
  hintUsage: { "target-pair-sum": 3 },
  settings: { theme: "light", updatedAt: "2026-12-03T10:00:00.000Z" },
});

const docB = toSyncedProgressPayload({
  solvedProblems: {
    "target-pair-sum": {
      slug: "target-pair-sum",
      solvedAt: "2026-11-29T08:00:00.000Z", // earlier!
      language: "python3",
      runtime: 10,
      attempts: 5,
    },
    "valid-delimiter-pairs": {
      slug: "valid-delimiter-pairs",
      solvedAt: "2026-12-01T09:00:00.000Z",
      language: "python3",
      runtime: 8,
    },
  },
  attemptsBySlug: { "target-pair-sum": 5 },
  activityDays: { "2026-12-01": 7, "2026-12-03": 1 },
  submissions: [
    {
      id: "s-b",
      problemSlug: "valid-delimiter-pairs",
      problemTitle: "Balanced Bracket Sequence",
      language: "python3",
      status: "passed",
      runtime: 8,
      timestamp: "2026-12-01T09:00:00.000Z",
    },
  ],
  testHistory: [
    {
      id: "t-2",
      mode: "mock",
      title: "Mock Test",
      topics: ["Arrays"],
      difficulty: "Mixed",
      score: 2,
      maxScore: 3,
      accuracy: 67,
      correctCount: 2,
      totalCount: 3,
      durationSeconds: 600,
      date: "2026-12-02T14:00:00.000Z",
    },
  ],
  hintUsage: { "target-pair-sum": 1, "valid-delimiter-pairs": 2 },
  settings: { theme: "dark", updatedAt: "2026-12-01T05:00:00.000Z" }, // older settings
});

const mergedAB = mergeProgressDocuments(docA, docB);
assert.strictEqual(Object.keys(mergedAB.solvedProblems).length, 2);
assert.strictEqual(mergedAB.solvedProblems["target-pair-sum"].firstSolvedAt, "2026-11-29T08:00:00.000Z");
assert.strictEqual(mergedAB.attemptsBySlug["target-pair-sum"], 5);
assert.strictEqual(mergedAB.attemptsBySlug["palindrome-sentence"], 1);
assert.strictEqual(mergedAB.activityDays["2026-12-01"], 7);
assert.strictEqual(mergedAB.activityDays["2026-12-02"], 5);
assert.strictEqual(mergedAB.activityDays["2026-12-03"], 1);
assert.strictEqual(mergedAB.submissions.length, 2);
assert.strictEqual(mergedAB.testHistory.length, 2);
assert.strictEqual(mergedAB.hintUsage["target-pair-sum"], 3);
assert.strictEqual(mergedAB.hintUsage["valid-delimiter-pairs"], 2);
assert.strictEqual(mergedAB.settings.theme, "light", "Newest settings updatedAt must win");
assert.strictEqual(hasMeaningfulProgress(createEmptySyncedProgress()), false);
assert.strictEqual(hasMeaningfulProgress(mergedAB), true);
console.log("  [PASS] Lossless merge rules verified across all fields.");

// 3. Key isolation between Guest and Signed-In User
console.log("\n3. Testing Guest vs Signed-In LocalStorage Key Isolation...");
assert.strictEqual(getProgressStorageKey(null), GUEST_STORAGE_KEY);
assert.notStrictEqual(getProgressStorageKey("uuid-123"), GUEST_STORAGE_KEY);
assert.notStrictEqual(getProgressStorageKey("uuid-123"), getProgressStorageKey("uuid-456"));
console.log("  [PASS] Guest and per-user storage keys strictly isolated.");

// 4. Optimistic concurrency conflict retry in RemoteProgressStore
console.log("\n4. Testing RemoteProgressStore 409 Conflict Merge + Retry...");
(async () => {
  let putCalls = 0;
  const origFetch = global.fetch;
  global.fetch = async (url, init) => {
    const parsed = JSON.parse(init.body);
    putCalls += 1;
    if (putCalls === 1) {
      assert.strictEqual(parsed.baseVersion, 1);
      return {
        status: 409,
        ok: false,
        json: async () => ({
          error: "Version conflict",
          currentVersion: 2,
          currentData: docB,
        }),
      };
    }
    assert.strictEqual(parsed.baseVersion, 2, "Retry must use currentVersion from 409 response");
    assert.strictEqual(
      Object.keys(parsed.data.solvedProblems).length,
      2,
      "Retry payload must contain merged solvedProblems from both browsers"
    );
    return {
      status: 200,
      ok: true,
      json: async () => ({ ok: true, version: 3, updatedAt: "2026-12-04T15:00:00.000Z" }),
    };
  };

  try {
    const store = new RemoteProgressStore();
    const res = await store.pushToServer(
      { ...docA, version: 1, userCodeDrafts: {} },
      1
    );
    assert.strictEqual(putCalls, 2);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.version, 3);
    console.log("  [PASS] 409 conflict automatically fetched, merged, and retried cleanly.");
  } finally {
    global.fetch = origFetch;
  }

  // 5. Server Route Handler Checks (/api/progress & /api/account with mocked Neon & Auth)
  console.log("\n5. Testing Server Route Handlers (401, 403 Origin, 413 Size, 400 Zod, 409 Conflict, DELETE Cascade)...");
  const dbRows = new Map(); // user_id -> { data, version, updated_at }
  let mockUser = { id: "11111111-1111-1111-1111-111111111111", provider: "github", name: "Test" };

  // Minimal NextRequest mock
  const makeReq = (method, bodyObj, headersMap = {}) => {
    const bodyStr = bodyObj !== undefined ? (typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj)) : "";
    const h = new Map(Object.entries({ host: "localhost:3000", origin: "http://localhost:3000", ...headersMap }));
    return {
      headers: { get: (k) => h.get(k.toLowerCase()) ?? null },
      text: async () => bodyStr,
    };
  };

  const progressSrc = fs.readFileSync(path.join(process.cwd(), "app/api/progress/route.ts"), "utf8");
  const progressJs = ts.transpileModule(progressSrc, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;

  const progMod = { exports: {} };
  const progReq = (id) => {
    if (id === "next/server") {
      return {
        NextRequest: class {},
        NextResponse: {
          json: (data, init = {}) => ({ status: init.status || 200, headers: init.headers || {}, data }),
        },
      };
    }
    if (id === "@/auth") return { getSafeSessionUser: async () => mockUser };
    if (id === "@/lib/db") {
      return {
        isDatabaseConfigured: () => true,
        queryRows: async (sql, params) => {
          if (sql.includes("SELECT data, version")) {
            const row = dbRows.get(params[0]);
            return row ? [row] : [];
          }
          if (sql.includes("INSERT INTO user_progress")) {
            if (dbRows.has(params[0])) return [];
            const row = { data: JSON.parse(params[1]), version: 1, updated_at: "2026-12-04T15:00:00Z" };
            dbRows.set(params[0], row);
            return [{ version: 1, updated_at: row.updated_at }];
          }
          if (sql.includes("UPDATE user_progress")) {
            const existing = dbRows.get(params[0]);
            if (!existing || existing.version !== params[2]) return [];
            const nextVer = existing.version + 1;
            const row = { data: JSON.parse(params[1]), version: nextVer, updated_at: "2026-12-04T15:01:00Z" };
            dbRows.set(params[0], row);
            return [{ version: nextVer, updated_at: row.updated_at }];
          }
          return [];
        },
      };
    }
    if (id === "@/lib/progress/schema") return loadTsModule("lib/progress/schema.ts");
    if (id === "@/lib/security/requestGuard") return loadTsModule("lib/security/requestGuard.ts");
    return require(id);
  };
  new Function("require", "module", "exports", progressJs)(progReq, progMod, progMod.exports);

  const { GET: getProg, PUT: putProg } = progMod.exports;

  // Unauthenticated -> 401
  const savedUser = mockUser;
  mockUser = null;
  const r401 = await getProg(makeReq("GET"));
  assert.strictEqual(r401.status, 401);
  assert.strictEqual(r401.headers["X-Robots-Tag"], "noindex, nofollow");
  mockUser = savedUser;

  // Bad cross-origin -> 403
  const r403 = await putProg(makeReq("PUT", { baseVersion: 0, data: cleanPayload }, { origin: "https://evil.example.com" }));
  assert.strictEqual(r403.status, 403);

  // Oversized payload > 256 KB -> 413
  const huge = "x".repeat(270 * 1024);
  const r413 = await putProg(makeReq("PUT", huge));
  assert.strictEqual(r413.status, 413);

  // Unknown field -> 400
  const r400 = await putProg(makeReq("PUT", { baseVersion: 0, data: { ...cleanPayload, userCodeDrafts: {} } }));
  assert.strictEqual(r400.status, 400);

  // Valid initial PUT baseVersion=0 -> 200 v1
  const rOk1 = await putProg(makeReq("PUT", { baseVersion: 0, data: docA }));
  assert.strictEqual(rOk1.status, 200);
  assert.strictEqual(rOk1.data.version, 1);

  // Browser 2 advances v1 -> v2
  const rOk2 = await putProg(makeReq("PUT", { baseVersion: 1, data: docB }));
  assert.strictEqual(rOk2.status, 200);
  assert.strictEqual(rOk2.data.version, 2);

  // Stale Browser 1 writes with baseVersion=1 -> 409 Conflict returning currentVersion=2!
  const r409 = await putProg(makeReq("PUT", { baseVersion: 1, data: docA }));
  assert.strictEqual(r409.status, 409);
  assert.strictEqual(r409.data.currentVersion, 2);

  console.log("  [PASS] /api/progress enforces 401, 403 Origin, 413 size cap, 400 Zod, and 409 optimistic locking.");

  // Test /api/account DELETE handler (cascades user_progress)
  const accountSrc = fs.readFileSync(path.join(process.cwd(), "app/api/account/route.ts"), "utf8");
  const accountJs = ts.transpileModule(accountSrc, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;

  const usersSet = new Set([savedUser.id]);
  const accMod = { exports: {} };
  const accReq = (id) => {
    if (id === "next/server") {
      return {
        NextRequest: class {},
        NextResponse: {
          json: (data, init = {}) => ({ status: init.status || 200, headers: init.headers || {}, data }),
        },
      };
    }
    if (id === "@/auth") return { getSafeSessionUser: async () => mockUser };
    if (id === "@/lib/db") {
      return {
        isDatabaseConfigured: () => true,
        getUserById: async (uid) => (usersSet.has(uid) ? { id: uid, provider: "github" } : null),
        deleteUserById: async (uid) => {
          const had = usersSet.delete(uid);
          dbRows.delete(uid); // ON DELETE CASCADE
          return had;
        },
        queryRows: async () => [],
      };
    }
    if (id === "@/lib/security/requestGuard") return loadTsModule("lib/security/requestGuard.ts");
    return require(id);
  };
  new Function("require", "module", "exports", accountJs)(accReq, accMod, accMod.exports);

  const { DELETE: delAccount } = accMod.exports;
  mockUser = null;
  const del401 = await delAccount(makeReq("DELETE"));
  assert.strictEqual(del401.status, 401);
  mockUser = savedUser;

  const del403 = await delAccount(makeReq("DELETE", undefined, { origin: "https://attacker.test" }));
  assert.strictEqual(del403.status, 403);

  const del200 = await delAccount(makeReq("DELETE"));
  assert.strictEqual(del200.status, 200);
  assert.strictEqual(dbRows.has(savedUser.id), false, "Progress must cascade delete with user");
  console.log("  [PASS] /api/account DELETE enforces 401/403 and cascades progress removal.");

  console.log("\n=======================================================");
  console.log("   ALL SYNC & SECURITY TESTS PASSED!                   ");
  console.log("=======================================================");
})();
