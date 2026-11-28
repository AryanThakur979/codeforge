import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const runtime = "edge";
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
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
            "radial-gradient(circle at 25% 25%, rgba(157, 0, 255, 0.22) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(0, 240, 255, 0.22) 0%, transparent 50%)",
          fontFamily: "sans-serif",
          color: "#ffffff",
          border: "2px solid rgba(0, 240, 255, 0.3)",
        }}
      >
        {/* Top Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              backgroundColor: "rgba(0, 240, 255, 0.15)",
              border: "2px solid rgba(0, 240, 255, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              color: "#00F0FF",
            }}
          >
            ⚡
          </div>
          <span
            style={{
              fontSize: "36px",
              fontWeight: 900,
              letterSpacing: "-1px",
              color: "#ffffff",
            }}
          >
            {siteConfig.name}
          </span>
          <span
            style={{
              marginLeft: "12px",
              padding: "6px 14px",
              borderRadius: "999px",
              fontSize: "14px",
              fontWeight: 700,
              backgroundColor: "rgba(0, 240, 255, 0.15)",
              border: "1px solid rgba(0, 240, 255, 0.4)",
              color: "#00F0FF",
            }}
          >
            100% Free Forever
          </span>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h1
            style={{
              fontSize: "62px",
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: "-2px",
              color: "#ffffff",
              margin: 0,
            }}
          >
            Master Algorithms in{" "}
            <span
              style={{
                color: "#00F0FF",
                textShadow: "0 0 40px rgba(0, 240, 255, 0.5)",
              }}
            >
              Futuristic 3D.
            </span>
          </h1>
          <p
            style={{
              fontSize: "24px",
              color: "#94A3B8",
              margin: 0,
              maxWidth: "850px",
              lineHeight: 1.4,
            }}
          >
            {siteConfig.description}
          </p>
        </div>

        {/* Bottom Feature Badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <div style={{ display: "flex", gap: "16px" }}>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "12px",
                fontSize: "15px",
                fontWeight: 700,
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                color: "#E2E8F0",
              }}
            >
              🚀 3,000+ Challenges
            </span>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "12px",
                fontSize: "15px",
                fontWeight: 700,
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                color: "#E2E8F0",
              }}
            >
              🌐 33+ Verified Runtimes
            </span>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "12px",
                fontSize: "15px",
                fontWeight: 700,
                backgroundColor: "rgba(0, 240, 255, 0.1)",
                border: "1px solid rgba(0, 240, 255, 0.3)",
                color: "#00F0FF",
              }}
            >
              ⚡ In-Browser WebAssembly
            </span>
          </div>

          <span style={{ fontSize: "16px", color: "#64748B", fontWeight: 600 }}>
            codeforge-eight-liart.vercel.app
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
