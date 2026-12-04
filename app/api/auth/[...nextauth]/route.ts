import { NextRequest, NextResponse } from "next/server";
import { getAuthProviderAvailability, handlers } from "@/auth";

export const runtime = "nodejs";

function withNoIndex(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export async function GET(req: NextRequest) {
  const availability = getAuthProviderAvailability();
  if (!availability.authEnabled) {
    // Allow guest clients querying /api/auth/session or /api/auth/providers to get clean non-error JSON
    if (req.nextUrl.pathname.endsWith("/session")) {
      return NextResponse.json(null, {
        status: 200,
        headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" },
      });
    }
    if (req.nextUrl.pathname.endsWith("/providers")) {
      return NextResponse.json({}, {
        status: 200,
        headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" },
      });
    }
    return NextResponse.json(
      { error: "Authentication is not configured on this instance." },
      { status: 503, headers: { "X-Robots-Tag": "noindex, nofollow" } }
    );
  }
  const res = await handlers.GET(req);
  return withNoIndex(res);
}

export async function POST(req: NextRequest) {
  const availability = getAuthProviderAvailability();
  if (!availability.authEnabled) {
    return NextResponse.json(
      { error: "Authentication is not configured on this instance." },
      { status: 503, headers: { "X-Robots-Tag": "noindex, nofollow" } }
    );
  }
  const res = await handlers.POST(req);
  return withNoIndex(res);
}
