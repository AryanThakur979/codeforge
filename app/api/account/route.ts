import { NextRequest, NextResponse } from "next/server";
import { getSafeSessionUser } from "@/auth";
import { deleteUserById, getUserById, isDatabaseConfigured, queryRows } from "@/lib/db";
import {
  checkSlidingRateLimit,
  getSaltedIpHash,
  verifySameOrigin,
} from "@/lib/security/requestGuard";

export const runtime = "nodejs";

const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store",
};

export async function GET(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Account system is not configured." },
      { status: 503, headers: NOINDEX_HEADERS }
    );
  }

  const user = await getSafeSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NOINDEX_HEADERS }
    );
  }

  const ipHash = getSaltedIpHash(req);
  if (
    !checkSlidingRateLimit(`account:get:user:${user.id}`, 30) ||
    !checkSlidingRateLimit(`account:get:ip:${ipHash}`, 60)
  ) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: NOINDEX_HEADERS }
    );
  }

  try {
    const dbUser = await getUserById(user.id);
    if (!dbUser) {
      return NextResponse.json(
        { error: "Account not found." },
        { status: 404, headers: NOINDEX_HEADERS }
      );
    }

    const progRows = await queryRows<{ version: number; updated_at: string }>(
      `SELECT version, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1;`,
      [user.id]
    );

    return NextResponse.json(
      {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image,
        provider: dbUser.provider,
        createdAt: dbUser.created_at,
        lastLoginAt: dbUser.last_login_at,
        progressVersion: progRows[0]?.version || 0,
        lastSyncAt: progRows[0]?.updated_at || null,
      },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load account." },
      { status: 500, headers: NOINDEX_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Account system is not configured." },
      { status: 503, headers: NOINDEX_HEADERS }
    );
  }

  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden cross-origin request." },
      { status: 403, headers: NOINDEX_HEADERS }
    );
  }

  const user = await getSafeSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NOINDEX_HEADERS }
    );
  }

  const ipHash = getSaltedIpHash(req);
  if (
    !checkSlidingRateLimit(`account:del:user:${user.id}`, 5) ||
    !checkSlidingRateLimit(`account:del:ip:${ipHash}`, 10)
  ) {
    return NextResponse.json(
      { error: "Too many account requests." },
      { status: 429, headers: NOINDEX_HEADERS }
    );
  }

  try {
    await deleteUserById(user.id);
    return NextResponse.json({ ok: true }, { status: 200, headers: NOINDEX_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete account." },
      { status: 500, headers: NOINDEX_HEADERS }
    );
  }
}
