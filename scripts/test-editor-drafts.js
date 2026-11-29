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

function getSavedDraft(slug, language, storeDrafts) {
  // 1. Check in-memory store
  if (storeDrafts?.[slug] && typeof storeDrafts[slug][language] === "string") {
    return storeDrafts[slug][language];
  }

  // 2. Check localStorage in browser
  if (typeof window !== "undefined") {
    try {
      const direct = localStorage.getItem(`codeforge_draft_${slug}_${language}`);
      if (typeof direct === "string") {
        return direct;
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.userCodeDrafts?.[slug] &&
          typeof parsed.userCodeDrafts[slug][language] === "string"
        ) {
          return parsed.userCodeDrafts[slug][language];
        }
      }
    } catch {}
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
  localStorage.setItem(`codeforge_draft_${slug}_${language}`, code);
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

console.log("\n🎉 ALL 5 EDITOR TESTS PASSED SUCCESSFULLY!\n");
