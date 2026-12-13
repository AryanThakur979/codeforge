import { NextRequest, NextResponse } from "next/server";
import { compareTokens, getProblemIOSpec } from "@/data/problems/ioSpecs";
import { getServerIOTests } from "@/data/problems/serverTests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SubmittedTestOutput {
  id: number;
  actual: unknown;
  error?: string;
  isTimeout?: boolean;
  runtime?: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const slug = body && typeof body.slug === "string" ? body.slug.trim() : "";
    const submitted = Array.isArray(body?.results) ? (body.results as SubmittedTestOutput[]) : null;

    if (!slug || !submitted) {
      return NextResponse.json({ error: "Invalid verification payload." }, { status: 400 });
    }

    const spec = getProblemIOSpec(slug);
    const hiddenTests = getServerIOTests(slug);
    if (!spec || hiddenTests.length === 0) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const byId = new Map<number, SubmittedTestOutput>();
    for (const r of submitted) {
      if (r && typeof r.id === "number") {
        byId.set(r.id, r);
      }
    }

    // Compare actual outputs against server-only hidden expected outputs without ever returning them
    const graded = hiddenTests.map((test) => {
      const attempt = byId.get(test.id);
      const rawActual =
        attempt?.actual === null || attempt?.actual === undefined
          ? ""
          : typeof attempt.actual === "object"
          ? JSON.stringify(attempt.actual)
          : String(attempt.actual);

      const passed =
        Boolean(attempt) &&
        !attempt?.error &&
        !attempt?.isTimeout &&
        compareTokens(rawActual, test.expectedOutput, spec.numericTolerance);

      return {
        testCaseId: test.id,
        passed,
        input: ["[Hidden Test]"],
        expected: "[Hidden]",
        actual: passed ? "[Hidden]" : attempt?.error ? attempt.error : rawActual,
        runtime: typeof attempt?.runtime === "number" ? attempt.runtime : 0,
        error: attempt?.error,
        isTimeout: Boolean(attempt?.isTimeout),
      };
    });

    return NextResponse.json(
      { results: graded },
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
      { error: "Unable to verify hidden test outputs." },
      { status: 500 }
    );
  }
}
