import crypto from "crypto";
import { NextRequest } from "next/server";
import { siteConfig } from "@/config/site";

const IP_SALT = process.env.RATE_LIMIT_SALT || "codeforge_progress_rate_salt_2026";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function getSaltedIpHash(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const rawIp = (forwarded ? forwarded.split(",")[0].trim() : realIp) || "127.0.0.1";
  return crypto.createHash("sha256").update(`${rawIp}:${IP_SALT}`).digest("hex");
}

export function checkSlidingRateLimit(
  key: string,
  maxRequests: number,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || now > existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

/**
 * Verifies same-origin Origin header for state-changing authenticated requests (CSRF defense-in-depth).
 */
export function verifySameOrigin(req: NextRequest): boolean {
  const originHeader = req.headers.get("origin");
  if (!originHeader) {
    // Allow same-origin requests where fetch/keepalive or SSR omitted Origin only if Sec-Fetch-Site says same-origin
    const secFetchSite = req.headers.get("sec-fetch-site");
    if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
      return false;
    }
    return true;
  }

  try {
    const parsedOrigin = new URL(originHeader);
    const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const siteHost = new URL(siteConfig.url).host;

    if (reqHost && parsedOrigin.host === reqHost) return true;
    if (parsedOrigin.host === siteHost) return true;

    // Allow local dev / test ports on localhost or 127.0.0.1
    if (
      (parsedOrigin.hostname === "localhost" || parsedOrigin.hostname === "127.0.0.1") &&
      (reqHost.startsWith("localhost") || reqHost.startsWith("127.0.0.1"))
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}
