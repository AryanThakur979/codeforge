import { NextRequest, NextResponse } from "next/server";
import { getProblemIOSpec } from "@/data/problems/ioSpecs";
import { getServerIOTests } from "@/data/problems/serverTests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const slug = body && typeof body.slug === "string" ? body.slug.trim() : "";

    if (!slug || !getProblemIOSpec(slug)) {
      return NextResponse.json({ inputs: [] }, { status: 200 });
    }

    const hiddenTests = getServerIOTests(slug);
    // Deliberately return ONLY inputs — expected outputs remain strictly server-only
    return NextResponse.json(
      {
        inputs: hiddenTests.map((t) => ({
          id: t.id,
          input: t.input,
          description: t.description,
        })),
      },
      {
        status: 200,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load hidden test inputs." },
      { status: 500 }
    );
  }
}
