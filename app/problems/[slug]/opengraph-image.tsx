import { ImageResponse } from "next/og";
import { getProblemBySlug } from "@/data/problems";
import { siteConfig } from "@/config/site";

export const runtime = "edge";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface Props {
  params: {
    slug: string;
  };
}

export default async function Image({ params }: Props) {
  const problem = getProblemBySlug(params.slug);
  const title = problem?.title || "Coding Challenge";
  const difficulty = problem?.difficulty || "Medium";
  const tags = problem?.tags?.slice(0, 4)?.join(" • ") || "Algorithms & Data Structures";

  const diffColor =
    difficulty === "Easy"
      ? "#10B981"
      : difficulty === "Hard"
      ? "#F43F5E"
      : "#F59E0B";

  const diffBg =
    difficulty === "Easy"
      ? "rgba(16, 185, 129, 0.15)"
      : difficulty === "Hard"
      ? "rgba(244, 63, 94, 0.15)"
      : "rgba(245, 158, 11, 0.15)";

  const diffBorder =
    difficulty === "Easy"
      ? "rgba(16, 185, 129, 0.4)"
      : difficulty === "Hard"
      ? "rgba(244, 63, 94, 0.4)"
      : "rgba(245, 158, 11, 0.4)";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 80px",
          backgroundColor: "#070A13",
          backgroundImage:
            "radial-gradient(circle at 80% 20%, rgba(0, 240, 255, 0.2) 0%, transparent 50%), radial-gradient(circle at 20% 80%, rgba(157, 0, 255, 0.2) 0%, transparent 50%)",
          fontFamily: "sans-serif",
          color: "#ffffff",
          border: "2px solid rgba(0, 240, 255, 0.3)",
        }}
      >
        {/* Top Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "14px",
                backgroundColor: "rgba(0, 240, 255, 0.15)",
                border: "2px solid rgba(0, 240, 255, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                color: "#00F0FF",
              }}
            >
              ⚡
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 900,
                letterSpacing: "-0.5px",
                color: "#ffffff",
              }}
            >
              {siteConfig.name}
            </span>
          </div>

          <span
            style={{
              padding: "8px 20px",
              borderRadius: "999px",
              fontSize: "16px",
              fontWeight: 800,
              backgroundColor: diffBg,
              border: `1.5px solid ${diffBorder}`,
              color: diffColor,
            }}
          >
            {difficulty}
          </span>
        </div>

        {/* Center Problem Title */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <span style={{ fontSize: "16px", color: "#00F0FF", fontWeight: 700, letterSpacing: "1px" }}>
            ALGORITHMIC CHALLENGE
          </span>
          <h1
            style={{
              fontSize: "64px",
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: "-1.5px",
              color: "#ffffff",
              margin: 0,
            }}
          >
            {title}
          </h1>
          <p
            style={{
              fontSize: "20px",
              color: "#94A3B8",
              margin: 0,
            }}
          >
            {tags}
          </p>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <span style={{ fontSize: "16px", color: "#E2E8F0", fontWeight: 600 }}>
            Practice in Python 3, JavaScript, TypeScript, C++, Java, &amp; 30+ languages
          </span>
          <span style={{ fontSize: "16px", color: "#00F0FF", fontWeight: 700 }}>
            100% Free • Zero Login
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
