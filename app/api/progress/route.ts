import { NextRequest, NextResponse } from "next/server";
import { getSafeSessionUser } from "@/auth";
import { isDatabaseConfigured, queryRows } from "@/lib/db";
import {
  PutProgressPayloadSchema,
  SyncedProgressDocument,
  createEmptySyncedProgress,
  toSyncedProgressPayload,
} from "@/lib/progress/schema";
import {
  checkSlidingRateLimit,
  getSaltedIpHash,
  verifySameOrigin,
} from "@/lib/security/requestGuard";

export const runtime = "nodejs";

const MAX_PROGRESS_BYTES = 262_144; // 256 KB strict cap

const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store",
};

interface DbProgressRow {
  data: SyncedProgressDocument;
  version: number;
  updated_at: string;
}

export async function GET(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Cloud progress sync is not configured." },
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
    !checkSlidingRateLimit(`progress:get:user:${user.id}`, 60) ||
    !checkSlidingRateLimit(`progress:get:ip:${ipHash}`, 90)
  ) {
    return NextResponse.json(
      { error: "Too many sync requests. Please wait a moment." },
      { status: 429, headers: NOINDEX_HEADERS }
    );
  }

  try {
    const rows = await queryRows<DbProgressRow>(
      `SELECT data, version, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1;`,
      [user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        {
          data: createEmptySyncedProgress(),
          version: 0,
          updatedAt: null,
        },
        { status: 200, headers: NOINDEX_HEADERS }
      );
    }

    const row = rows[0];
    return NextResponse.json(
      {
        data: toSyncedProgressPayload(row.data || {}),
        version: Number(row.version) || 1,
        updatedAt: row.updated_at || null,
      },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load saved progress." },
      { status: 500, headers: NOINDEX_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Cloud progress sync is not configured." },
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
    !checkSlidingRateLimit(`progress:put:user:${user.id}`, 45) ||
    !checkSlidingRateLimit(`progress:put:ip:${ipHash}`, 75)
  ) {
    return NextResponse.json(
      { error: "Too many sync writes. Please wait a moment." },
      { status: 429, headers: NOINDEX_HEADERS }
    );
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > MAX_PROGRESS_BYTES) {
    return NextResponse.json(
      { error: "Progress document exceeds 256 KB limit." },
      { status: 413, headers: NOINDEX_HEADERS }
    );
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_PROGRESS_BYTES) {
    return NextResponse.json(
      { error: "Progress document exceeds 256 KB limit." },
      { status: 413, headers: NOINDEX_HEADERS }
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON body." },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const parsed = PutProgressPayloadSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid progress payload schema." },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const { baseVersion, data } = parsed.data;
  const serialized = JSON.stringify(toSyncedProgressPayload(data));

  try {
    if (baseVersion === 0) {
      const inserted = await queryRows<{ version: number; updated_at: string }>(
        `
        INSERT INTO user_progress (user_id, data, version, updated_at)
        VALUES ($1, $2::jsonb, 1, now())
        ON CONFLICT (user_id) DO NOTHING
        RETURNING version, updated_at;
        `,
        [user.id, serialized]
      );

      if (inserted.length > 0) {
        return NextResponse.json(
          {
            ok: true,
            version: Number(inserted[0].version) || 1,
            updatedAt: inserted[0].updated_at,
          },
          { status: 200, headers: NOINDEX_HEADERS }
        );
      }

      // Already exists on server -> optimistic conflict
      const currentRows = await queryRows<DbProgressRow>(
        `SELECT data, version, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1;`,
        [user.id]
      );
      const curr = currentRows[0];
      return NextResponse.json(
        {
          error: "Version conflict",
          currentVersion: Number(curr?.version) || 1,
          currentData: toSyncedProgressPayload(curr?.data || {}),
        },
        { status: 409, headers: NOINDEX_HEADERS }
      );
    }

    // Optimistic concurrency update matching baseVersion
    const updated = await queryRows<{ version: number; updated_at: string }>(
      `
      UPDATE user_progress
      SET data = $2::jsonb, version = version + 1, updated_at = now()
      WHERE user_id = $1 AND version = $3
      RETURNING version, updated_at;
      `,
      [user.id, serialized, baseVersion]
    );

    if (updated.length > 0) {
      return NextResponse.json(
        {
          ok: true,
          version: Number(updated[0].version) || baseVersion + 1,
          updatedAt: updated[0].updated_at,
        },
        { status: 200, headers: NOINDEX_HEADERS }
      );
    }

    // Version mismatch or row missing -> fetch authoritative server row for merge retry
    const currentRows = await queryRows<DbProgressRow>(
      `SELECT data, version, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1;`,
      [user.id]
    );

    if (currentRows.length === 0) {
      return NextResponse.json(
        {
          error: "Version conflict",
          currentVersion: 0,
          currentData: createEmptySyncedProgress(),
        },
        { status: 409, headers: NOINDEX_HEADERS }
      );
    }

    const curr = currentRows[0];
    return NextResponse.json(
      {
        error: "Version conflict",
        currentVersion: Number(curr.version) || 1,
        currentData: toSyncedProgressPayload(curr.data || {}),
      },
      { status: 409, headers: NOINDEX_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save progress." },
      { status: 500, headers: NOINDEX_HEADERS }
    );
  }
}
