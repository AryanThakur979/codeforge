export const WELCOME_GATE_STORAGE_KEY = "cf-welcome-v1";
export const WELCOME_GATE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export type WelcomeGateChoice = "guest" | "github" | "google";

export interface WelcomeGateRecord {
  choice: WelcomeGateChoice;
  timestamp: number;
}

/**
 * Reads the persisted welcome gate decision if present and still within 30 days.
 */
export function readWelcomeGateDecision(): WelcomeGateRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WELCOME_GATE_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<WelcomeGateRecord> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.timestamp !== "number" ||
      !Number.isFinite(parsed.timestamp)
    ) {
      return null;
    }

    if (
      parsed.choice !== "guest" &&
      parsed.choice !== "github" &&
      parsed.choice !== "google"
    ) {
      return null;
    }

    const age = Date.now() - parsed.timestamp;
    if (age >= WELCOME_GATE_TTL_MS) {
      return null;
    }

    return {
      choice: parsed.choice,
      timestamp: parsed.timestamp,
    };
  } catch {
    return null;
  }
}

/**
 * Persists the visitor's welcome dialog choice with current timestamp.
 */
export function writeWelcomeGateDecision(choice: WelcomeGateChoice): void {
  if (typeof window === "undefined") return;
  try {
    const payload: WelcomeGateRecord = {
      choice,
      timestamp: Date.now(),
    };
    window.localStorage.setItem(WELCOME_GATE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing access errors cleanly
  }
}

/**
 * Returns true if the visitor made a welcome gate choice within the last 30 days.
 */
export function hasRecentWelcomeDecision(): boolean {
  return readWelcomeGateDecision() !== null;
}

/**
 * Checks whether the current URL suppresses the welcome gate via ?nogate=1.
 */
export function hasNoGateQueryParam(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get("nogate") === "1";
  } catch {
    return false;
  }
}

const CRAWLER_UA_PATTERN =
  /googlebot|bingbot|duckduckbot|baiduspider|yandexbot|yandex\.com\/bots|slurp|facebot|facebookexternalhit|ia_archiver|applebot|twitterbot|linkedinbot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|chatgpt-user|ccbot|perplexitybot|sogou|exabot|screaming frog|headlesschrome|phantomjs|slimerjs|\bbot\b|crawler|spider/i;

/**
 * Best-effort check to skip the welcome gate for search-engine crawlers and automated agents.
 */
export function isAutomatedVisitor(): boolean {
  if (typeof navigator === "undefined") return false;
  try {
    const nav = navigator as Navigator & { webdriver?: boolean };
    if (nav.webdriver === true) {
      return true;
    }
    const ua = nav.userAgent || "";
    if (CRAWLER_UA_PATTERN.test(ua)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
