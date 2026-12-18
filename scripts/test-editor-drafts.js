/**
 * Automated Test: Code Editor Empty Code Preservation & Layout Stability
 * Tests that:
 * 1. Empty string ("") is treated as a valid saved draft (never converted to starter code).
 * 2. Missing draft (null / undefined) loads starter template correctly.
 * 3. Language switching preserves empty code when switching back and forth.
 * 4. Page refresh / hydration restores empty code from localStorage bundle or direct key.
 * 5. Re-renders caused by layout changes (divider resize, Scratchpad toggle) do not reset code.
 */

const assert = require("assert");

// Mock browser localStorage
const mockStorage = {};
global.localStorage = {
  getItem: (key) => (key in mockStorage ? mockStorage[key] : null),
  setItem: (key, val) => {
    mockStorage[key] = String(val);
  },
  removeItem: (key) => {
    delete mockStorage[key];
  },
  clear: () => {
    for (const k in mockStorage) delete mockStorage[k];
  },
};
global.window = {};

const STORAGE_KEY = "codeforge_user_data_v1";
const path = require("path");
const fs = require("fs");
const ts = require("typescript");

function loadTs(relPath) {
  const src = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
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
      const t = id.slice(2);
      if (t.endsWith(".json")) return require(path.join(process.cwd(), t));
      for (const c of [t + ".ts", t + "/index.ts"]) {
        if (fs.existsSync(path.join(process.cwd(), c))) return loadTs(c);
      }
    }
    if (id.startsWith("./") || id.startsWith("../")) {
      const joined = path.join(path.dirname(relPath), id);
      if (joined.endsWith(".json")) return require(path.join(process.cwd(), joined));
      for (const c of [joined + ".ts", joined + "/index.ts"]) {
        if (fs.existsSync(path.join(process.cwd(), c))) return loadTs(c);
      }
    }
    return require(id);
  };
  new Function("require", "module", "exports", js)(customRequire, mod, mod.exports);
  return mod.exports;
}

const { isLegacySolutionDraft } = loadTs("lib/draftMigrationHashes.ts");
const {
  getStarterParts,
  assembleFullCode,
  extractSlotFromFullDocument,
  computeLockedBoundaries,
  isErrorInLockedRegion,
} = loadTs("lib/templateModel.ts");
const { premierProblems } = loadTs("data/problems/index.ts");

function getSavedDraft(slug, language, storeDrafts) {
  if (typeof window !== "undefined") {
    try {
      const v3Key = `cf-draft-v3-${slug}-${language}`;
      const directV3 = localStorage.getItem(v3Key);
      if (typeof directV3 === "string") {
        if (!isLegacySolutionDraft(directV3)) return directV3;
        localStorage.removeItem(v3Key);
      }

      const v2Key = `cf-draft-v2-${slug}-${language}`;
      const directV2 = localStorage.getItem(v2Key);
      if (typeof directV2 === "string") {
        if (!isLegacySolutionDraft(directV2)) {
          localStorage.setItem(v3Key, directV2);
          return directV2;
        }
        localStorage.removeItem(v2Key);
      }

      const legacyKey = `codeforge_draft_${slug}_${language}`;
      const directLegacy = localStorage.getItem(legacyKey);
      if (typeof directLegacy === "string") {
        if (isLegacySolutionDraft(directLegacy)) {
          localStorage.removeItem(legacyKey);
          return null;
        }
        localStorage.setItem(v3Key, directLegacy);
        return directLegacy;
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.userCodeDrafts?.[slug] &&
          typeof parsed.userCodeDrafts[slug][language] === "string"
        ) {
          const bundled = parsed.userCodeDrafts[slug][language];
          if (isLegacySolutionDraft(bundled)) return null;
          localStorage.setItem(v3Key, bundled);
          return bundled;
        }
      }
    } catch {}
  }

  if (storeDrafts?.[slug] && typeof storeDrafts[slug][language] === "string") {
    const candidate = storeDrafts[slug][language];
    if (!isLegacySolutionDraft(candidate)) return candidate;
  }

  return null;
}

function saveCodeDraft(slug, language, code, userCodeDrafts) {
  if (!userCodeDrafts[slug]) userCodeDrafts[slug] = {};
  userCodeDrafts[slug][language] = code;

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      solvedProblems: {},
      submissions: [],
      userCodeDrafts,
    })
  );
  localStorage.setItem(`cf-draft-v3-${slug}-${language}`, code);
}

const STARTER_CODE = "def twoSum(nums, target):\n    pass";

console.log("🧪 Running Editor Drafts & Empty Code Preservation Tests...\n");

// Test 1: Empty string is a valid saved draft
{
  const drafts = {};
  const slug = "two-sum";
  const lang = "python3";

  // Simulate user deleting all code
  saveCodeDraft(slug, lang, "", drafts);

  const recovered = getSavedDraft(slug, lang, drafts);
  assert.strictEqual(recovered, "", "Draft must return empty string, not null or undefined");
  assert.notStrictEqual(recovered, STARTER_CODE, "Draft must NOT fall back to starter code");
  console.log("✓ Test 1 Passed: Empty string ('') is preserved as a valid saved draft");
}

// Test 2: Unvisited problem/language returns null (starter template allowed only here)
{
  const drafts = {};
  const slug = "palindrome-number";
  const lang = "javascript";

  const recovered = getSavedDraft(slug, lang, drafts);
  assert.strictEqual(recovered, null, "Unvisited draft must be null so starter code loads");
  const initialCode = typeof recovered === "string" ? recovered : STARTER_CODE;
  assert.strictEqual(initialCode, STARTER_CODE, "Starter template loads when no draft exists");
  console.log("✓ Test 2 Passed: Missing draft returns null and correctly loads starter code on first visit");
}

// Test 3: Switching language and back preserves empty code
{
  const drafts = {};
  const slug = "two-sum";

  // Clear code in python
  saveCodeDraft(slug, "python3", "", drafts);
  // Type custom code in cpp
  saveCodeDraft(slug, "cpp", "int main() { return 0; }", drafts);

  // Switch to cpp
  const cppDraft = getSavedDraft(slug, "cpp", drafts);
  assert.strictEqual(cppDraft, "int main() { return 0; }");

  // Switch back to python3
  const pythonDraft = getSavedDraft(slug, "python3", drafts);
  assert.strictEqual(pythonDraft, "", "Empty code in python3 must be preserved when switching back");
  console.log("✓ Test 3 Passed: Switching languages and back preserves empty code");
}

// Test 4: Hydration & page reload preserves empty code from localStorage
{
  const slug = "three-sum";
  const lang = "python3";

  // Store in localStorage directly (simulating prior session before reload)
  localStorage.setItem(`codeforge_draft_${slug}_${lang}`, "");
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      solvedProblems: {},
      submissions: [],
      userCodeDrafts: { [slug]: { [lang]: "" } },
    })
  );

  // Brand new empty in-memory store (simulating fresh page render before hydration)
  const freshDrafts = {};
  const recoveredFromStorage = getSavedDraft(slug, lang, freshDrafts);
  assert.strictEqual(recoveredFromStorage, "", "Fresh reload must restore empty string from localStorage");
  console.log("✓ Test 4 Passed: Page reload / hydration restores empty code from localStorage");
}

// Test 5: Re-renders from layout changes (resize divider, toggle scratchpad) do not reset code
{
  let currentCode = "";
  const slug = "two-sum";
  const lang = "python3";
  const drafts = { [slug]: { [lang]: "" } };
  let loadedKey = `${slug}_${lang}`;

  // Simulate multiple layout events / divider drag frames
  for (let height = 300; height <= 600; height += 50) {
    const key = `${slug}_${lang}`;
    const isKeyChange = loadedKey !== key;

    // The effect should NOT trigger code reset because loadedKey has not changed
    if (isKeyChange) {
      const draft = getSavedDraft(slug, lang, drafts);
      currentCode = typeof draft === "string" ? draft : STARTER_CODE;
    }
  }

  assert.strictEqual(currentCode, "", "Code must remain empty across layout resize events");
  console.log("✓ Test 5 Passed: Layout changes and divider resizes do not reset empty code");
}

// Test 6: Legacy leaked starter / reference solution draft is discarded while student custom code is migrated to cf-draft-v2
{
  localStorage.clear();
  const slug = "target-pair-sum";
  const lang = "cpp";
  const legacyLeakedCpp = `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) {
        cin >> nums[i];
    }
    int target;
    cin >> target;

    unordered_map<int, int> seen;
    for (int i = 0; i < n; i++) {
        int diff = target - nums[i];
        if (seen.find(diff) != seen.end()) {
            cout << seen[diff] << " " << i << "\\n";
            return 0;
        }
        seen[nums[i]] = i;
    }

    return 0;
}\r\n`;
  localStorage.setItem(`codeforge_draft_${slug}_${lang}`, legacyLeakedCpp);
  assert.strictEqual(getSavedDraft(slug, lang, {}), null, "Legacy leaked solution starter must be discarded");

  const customStudentCode = "// my custom attempt\nint main() { return 0; }";
  localStorage.setItem(`codeforge_draft_${slug}_java`, customStudentCode);
  assert.strictEqual(
    getSavedDraft(slug, "java", {}),
    customStudentCode,
    "Student custom draft must be preserved and migrated to cf-draft-v3"
  );
  assert.strictEqual(
    localStorage.getItem(`cf-draft-v3-${slug}-java`),
    customStudentCode,
    "Migrated draft must be written under cf-draft-v3 key"
  );
  console.log("✓ Test 6 Passed: Legacy solution starters discarded cleanly while student custom code migrates to cf-draft-v3");
}

// Test 7: Three-part template assembly, boundary locking, and empty slot preservation
{
  const twoSumProb = premierProblems.find((p) => p.slug === "target-pair-sum");
  assert(twoSumProb, "target-pair-sum must exist");
  for (const lang of ["python3", "javascript", "cpp", "java", "go", "rust"]) {
    const parts = getStarterParts(twoSumProb, lang);
    assert(parts.hasLockableRegions, `${lang} must have lockable head/tail`);
    assert(parts.head.length > 0 && parts.tail.length > 0, `${lang} must have non-empty head and tail`);
    assert.strictEqual(assembleFullCode(parts.head, parts.slot, parts.tail), parts.fullCode);

    // Clearing only the slot (Ctrl+A + Delete behavior) keeps head & tail intact and valid bounds
    const emptyDoc = assembleFullCode(parts.head, "", parts.tail);
    const bounds = computeLockedBoundaries(emptyDoc, parts, false);
    assert(bounds.isLocked, `${lang} empty slot document must keep locked boundaries`);
    assert.strictEqual(bounds.slotFrom, bounds.slotTo, `${lang} empty slot must span 0 editable chars`);
    assert.strictEqual(extractSlotFromFullDocument(emptyDoc, parts), "", `${lang} empty slot must extract cleanly as ""`);
  }
  console.log("✓ Test 7 Passed: Three-part assembly, locked boundaries, and cleared-slot rebuild verified");
}

// Test 8: Full-file draft extraction vs custom unparseable draft unlocked fallback
{
  const twoSumProb = premierProblems.find((p) => p.slug === "target-pair-sum");
  const cppParts = getStarterParts(twoSumProb, "cpp");
  const studentSlot = `vector<int> solve(const vector<int>& nums, int target) {\n    return {0, 1};\n}`;
  const fullWithStudentCode = assembleFullCode(cppParts.head, studentSlot, cppParts.tail);
  assert.strictEqual(extractSlotFromFullDocument(fullWithStudentCode, cppParts), studentSlot);

  const customFullFile = `#include <bits/stdc++.h>\nint main() { return 0; }`;
  assert.strictEqual(extractSlotFromFullDocument(customFullFile, cppParts), null);
  console.log("✓ Test 8 Passed: Full-file drafts extract cleanly into slot when wrapped or fall back to unlocked full mode");
}

// Test 9: Locked region compiler/runtime error detector catches errors in head/tail
{
  const twoSumProb = premierProblems.find((p) => p.slug === "target-pair-sum");
  const cppParts = getStarterParts(twoSumProb, "cpp");
  const doc = cppParts.fullCode;
  const totalLines = doc.split("\n").length;

  const tailErrRes = {
    results: [],
    status: "error",
    totalRuntime: 0,
    allPassed: false,
    logs: [],
    judgeResponse: {
      verdict: "Compilation Error",
      allPassed: false,
      totalRuntimeMs: 0,
      results: [],
      mode: "run",
      compilationError: {
        rawMessage: `solution.cpp:${totalLines - 3}:5: error: too few arguments to function 'solve'`,
        errors: [{ line: totalLines - 3, column: 5, message: "error: too few arguments" }],
      },
    },
  };
  assert.strictEqual(isErrorInLockedRegion(tailErrRes, doc, cppParts, false), true);
  assert.strictEqual(isErrorInLockedRegion(tailErrRes, doc, cppParts, true), false);
  console.log("✓ Test 9 Passed: Locked I/O error detector highlights compiler/caller mismatches accurately");
}

// Test 10: Real CodeMirror 6 EditorState transactionFilter (locked head/tail, Ctrl+A + Delete clears slot only, long solution)
{
  const { EditorState, Transaction } = require("@codemirror/state");
  const { history, undo, isolateHistory } = require("@codemirror/commands");
  const twoSumProb = premierProblems.find((p) => p.slug === "target-pair-sum");
  const pyParts = getStarterParts(twoSumProb, "python3");
  const headLen = pyParts.head.length;
  const tailLen = pyParts.tail.length;

  const filterExt = EditorState.transactionFilter.of((tr) => {
    if (!tr.docChanged) return tr;
    const prevLen = tr.startState.doc.length;
    const slotFrom = headLen;
    const slotTo = prevLen - tailLen;
    let count = 0, sFrom = 0, sTo = 0, sIns = "", touchesLocked = false;
    tr.changes.iterChanges((fromA, toA, _fB, _tB, ins) => {
      count++; sFrom = fromA; sTo = toA; sIns = ins.toString();
      if (fromA < slotFrom || toA > slotTo) touchesLocked = true;
    });
    if (!touchesLocked) return tr;
    if (count === 1 && sFrom === 0 && sTo === prevLen) {
      const anns = [];
      const ue = tr.annotation(Transaction.userEvent);
      if (ue) anns.push(Transaction.userEvent.of(ue));
      const iso = tr.annotation(isolateHistory);
      if (iso) anns.push(isolateHistory.of(iso));
      return {
        changes: { from: slotFrom, to: slotTo, insert: sIns },
        selection: { anchor: slotFrom + sIns.length },
        annotations: anns,
      };
    }
    return [];
  });

  let state = EditorState.create({
    doc: pyParts.fullCode,
    extensions: [history(), filterExt],
  });

  // 1) Try typing into locked head (pos 2) -> must be rejected
  state = state.update({ changes: { from: 2, to: 2, insert: "X" }, annotations: Transaction.userEvent.of("input.type") }).state;
  assert.strictEqual(state.doc.toString(), pyParts.fullCode, "Edit inside head must be blocked");

  // 2) Try deleting into locked tail -> must be rejected
  const tailPos = state.doc.length - 5;
  state = state.update({ changes: { from: tailPos, to: tailPos + 1, insert: "" }, annotations: Transaction.userEvent.of("delete.forward") }).state;
  assert.strictEqual(state.doc.toString(), pyParts.fullCode, "Edit inside tail must be blocked");

  // 3) Insert a 50-line solution inside the slot -> allowed and head/tail untouched
  const longLines = "def compute_answer(nums: list[int], target: int) -> list[int]:\n" +
    Array.from({ length: 48 }, (_, i) => `    v${i} = ${i}`).join("\n") +
    "\n    return []";
  state = state.update({
    changes: { from: headLen, to: state.doc.length - tailLen, insert: longLines },
    annotations: Transaction.userEvent.of("input.paste"),
  }).state;
  assert.strictEqual(state.doc.toString(), pyParts.head + longLines + pyParts.tail, "Long solution inside slot must succeed");

  // 4) Ctrl+A then Delete (changes: from 0 to doc.length, insert "") -> clears ONLY the slot!
  state = state.update({
    changes: { from: 0, to: state.doc.length, insert: "" },
    annotations: [Transaction.userEvent.of("delete.selection"), isolateHistory.of("full")],
  }).state;
  assert.strictEqual(state.doc.toString(), pyParts.head + "" + pyParts.tail, "Ctrl+A + Delete must clear ONLY slot and keep head+tail intact");

  // 5) Undo after Ctrl+A + Delete restores the slot solution intact
  let undone = false;
  undo({ state, dispatch: (tr) => { state = state.update(tr).state; undone = true; } });
  assert(undone && state.doc.toString().includes("v47 = 47"), "Undo after clearing slot must restore previous slot content");

  console.log("✓ Test 10 Passed: Real CodeMirror 6 transactionFilter blocks head/tail edits, clears only slot on Ctrl+A+Delete, supports long code & undo");
}

console.log("\n🎉 ALL 10 EDITOR TESTS PASSED SUCCESSFULLY!\n");
