import { NextResponse } from "next/server";
import { getAuthProviderAvailability, getSafeSessionUser } from "@/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const availability = getAuthProviderAvailability();
  if (!availability.authEnabled) {
    return NextResponse.json(
      {
        authEnabled: false,
        github: false,
        google: false,
        user: null,
      },
      {
        status: 200,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const user = await getSafeSessionUser();
  return NextResponse.json(
    {
      authEnabled: true,
      github: availability.github,
      google: availability.google,
      user,
    },
    {
      status: 200,
      headers: {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      },
    }
  );
}
