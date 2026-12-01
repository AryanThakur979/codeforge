"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { siteConfig } from "@/config/site";
import { useEffects } from "@/components/effects/EffectsContext";

export type CreatorAvatarSize = "sm" | "md" | "lg" | "xl" | number;

interface CreatorAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: CreatorAvatarSize;
  className?: string;
}

const SIZE_MAP: Record<"sm" | "md" | "lg" | "xl", number> = {
  sm: 52,
  md: 72,
  lg: 96,
  xl: 116,
};

interface SparkParticle {
  id: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
}

const SPARK_COLORS = [
  "var(--accent-cyan)",
  "var(--accent-purple)",
  "var(--accent-pink)",
  "#38bdf8",
  "#c084fc",
];

export function CreatorAvatar({
  name,
  avatarUrl,
  size = "lg",
  className = "",
}: CreatorAvatarProps) {
  const { config, isReducedMotionSystem, isTouchDevice } = useEffects();

  const pixelSize = typeof size === "number" ? size : SIZE_MAP[size];
  const initial = (name || "A").trim().charAt(0).toUpperCase() || "A";
  const trimmedAvatarUrl = avatarUrl?.trim() || "";

  const [imgError, setImgError] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [hasEntered, setHasEntered] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPopping, setIsPopping] = useState(false);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [prefersReducedMedia, setPrefersReducedMedia] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tiltSurfaceRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const popTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sparkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstCounterRef = useRef(0);

  // Reset image error state if avatarUrl prop changes
  useEffect(() => {
    setImgError(false);
  }, [trimmedAvatarUrl]);

  // Listen to prefers-reduced-motion directly as well
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMedia(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMedia(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Pause animations when tab is hidden
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVis = () => setIsTabHidden(document.visibilityState === "hidden");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Pause animations off-screen + trigger one-time entrance pop when scrolled into view
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      setIsInView(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      { threshold: 0.15 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  const reducedMotion = isReducedMotionSystem || prefersReducedMedia;
  const effectsOff = config.level === "off" || reducedMotion;
  const isLightModeFx = config.level === "light";
  const isInteractive = !effectsOff;
  const isAnimating = !effectsOff && isInView && !isTabHidden;
  const allowTilt = isAnimating && !isTouchDevice && !isLightModeFx;

  // Smoothly speed up the conic ring on hover via Web Animations playbackRate (no angle jump)
  useEffect(() => {
    const ringEl = ringRef.current;
    if (!ringEl || typeof ringEl.getAnimations !== "function") return;
    const anims = ringEl.getAnimations();
    for (const anim of anims) {
      try {
        anim.playbackRate = isHovered && allowTilt ? 2.2 : 1;
      } catch {}
    }
  }, [isHovered, allowTilt]);

  // Cleanup timers & pending rAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
      if (sparkTimerRef.current) clearTimeout(sparkTimerRef.current);
    };
  }, []);

  const resetTilt = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (tiltSurfaceRef.current) {
      tiltSurfaceRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowTilt || e.pointerType !== "mouse") return;
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    // Max ~12 degrees tilt toward cursor
    const maxDeg = 12;
    const rotY = (px - 0.5) * 2 * maxDeg;
    const rotX = (0.5 - py) * 2 * maxDeg;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (tiltSurfaceRef.current) {
        tiltSurfaceRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = "0.85";
        glareRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.28), transparent 62%)`;
      }
    });
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") {
      setIsHovered(true);
    }
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    resetTilt();
  };

  const triggerBurst = useCallback(() => {
    if (!isInteractive) return;

    // Pop animation
    setIsPopping(true);
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    popTimerRef.current = setTimeout(() => setIsPopping(false), 260);

    // Sparkle burst particles radiating around the badge
    const count = isLightModeFx ? 6 : 10;
    const radiusBase = pixelSize * 0.62;
    const batch = ++burstCounterRef.current;
    const nextSparks: SparkParticle[] = Array.from({ length: count }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / count + ((i % 2) * 0.18);
      const dist = radiusBase + (i % 3) * 8;
      return {
        id: batch * 100 + i,
        tx: Math.round(Math.cos(angle) * dist),
        ty: Math.round(Math.sin(angle) * dist),
        color: SPARK_COLORS[i % SPARK_COLORS.length],
        size: i % 2 === 0 ? 6 : 4,
      };
    });

    setSparks(nextSparks);
    if (sparkTimerRef.current) clearTimeout(sparkTimerRef.current);
    sparkTimerRef.current = setTimeout(() => setSparks([]), 560);
  }, [isInteractive, isLightModeFx, pixelSize]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerBurst();
    }
  };

  const fontSizeStyle = useMemo(
    () => ({ fontSize: `${Math.round(pixelSize * 0.42)}px` }),
    [pixelSize]
  );

  const playState: "running" | "paused" = isAnimating ? "running" : "paused";
  const showPhoto = Boolean(trimmedAvatarUrl) && !imgError;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`${name}, creator of ${siteConfig.name}`}
      tabIndex={isInteractive ? 0 : undefined}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={triggerBurst}
      onKeyDown={handleKeyDown}
      style={{
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
        perspective: "650px",
      }}
      className={`relative shrink-0 select-none rounded-full transition-[transform,opacity] duration-500 ease-out ${
        isInteractive
          ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          : ""
      } ${
        hasEntered || effectsOff
          ? "opacity-100 scale-100 rotate-0"
          : "opacity-0 scale-[0.82] -rotate-6"
      } ${className}`}
    >
      {/* Soft Breathing Outer Glow */}
      <div
        aria-hidden="true"
        className="absolute -inset-2 rounded-full pointer-events-none blur-md"
        style={{
          background:
            "conic-gradient(from 0deg, var(--accent-cyan), var(--accent-purple), var(--accent-pink), var(--accent-cyan))",
          opacity: effectsOff ? 0.28 : undefined,
          animation: effectsOff ? "none" : "cf-avatar-breathe 4s ease-in-out infinite",
          animationPlayState: playState,
        }}
      />

      {/* Orbiting Tiny Glowing Dots (GPU transform rotation only) */}
      {!effectsOff && (
        <>
          <div
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-full pointer-events-none"
            style={{
              animation: "cf-avatar-spin 9s linear infinite",
              animationPlayState: playState,
            }}
          >
            <span
              className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-forge-cyan shadow-[0_0_8px_var(--accent-cyan)]"
            />
          </div>

          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-full pointer-events-none"
            style={{
              animation: "cf-avatar-spin-reverse 13.5s linear infinite",
              animationPlayState: playState,
            }}
          >
            <span
              className="absolute bottom-1 right-2 w-1.5 h-1.5 rounded-full bg-forge-purple shadow-[0_0_8px_var(--accent-purple)]"
            />
          </div>

          {!isLightModeFx && (
            <div
              aria-hidden="true"
              className="absolute -inset-2.5 rounded-full pointer-events-none"
              style={{
                animation: "cf-avatar-spin 18s linear infinite",
                animationPlayState: playState,
              }}
            >
              <span
                className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-forge-pink shadow-[0_0_8px_var(--accent-pink)]"
              />
            </div>
          )}
        </>
      )}

      {/* Click / Tap Burst Sparkle Particles */}
      {sparks.length > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none flex items-center justify-center z-30"
        >
          {sparks.map((sp) => (
            <span
              key={sp.id}
              className="absolute rounded-full"
              style={
                {
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 8px ${sp.color}`,
                  "--tx": `${sp.tx}px`,
                  "--ty": `${sp.ty}px`,
                  animation: "cf-avatar-spark 540ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 3D Tilt + Pop Scale Layer */}
      <div
        className={`w-full h-full transition-transform duration-200 ease-out ${
          isPopping ? "scale-110" : "scale-100"
        }`}
      >
        <div
          ref={tiltSurfaceRef}
          className="relative w-full h-full rounded-full transition-transform duration-150 ease-out shadow-[0_10px_28px_rgba(2,132,199,0.28)] dark:shadow-[0_0_24px_rgba(0,240,255,0.22)]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Rotating Conic-Gradient Ring */}
          <div className="absolute inset-0 rounded-full overflow-hidden p-[3px]">
            <div
              ref={ringRef}
              aria-hidden="true"
              className="absolute -inset-3"
              style={{
                background:
                  "conic-gradient(from 0deg, var(--accent-cyan), var(--accent-purple), var(--accent-pink), var(--accent-cyan))",
                animation: effectsOff ? "none" : "cf-avatar-spin 6.5s linear infinite",
                animationPlayState: playState,
              }}
            />

            {/* Dark Glass Inner Surface + Thin Inner Border */}
            <div className="relative z-10 w-full h-full rounded-full bg-gradient-to-br from-slate-900 via-[#0d142a] to-slate-950 border border-white/25 dark:border-white/15 flex items-center justify-center overflow-hidden">
              {showPhoto ? (
                <img
                  src={trimmedAvatarUrl}
                  alt={`${name}, creator of ${siteConfig.name}`}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <>
                  {/* Subtle Ambient Inner Tint */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(0,240,255,0.18),transparent_60%),radial-gradient(circle_at_75%_80%,rgba(255,0,122,0.16),transparent_60%)] pointer-events-none"
                  />

                  {/* Gradient Fill Initial */}
                  <span
                    aria-hidden="true"
                    style={fontSizeStyle}
                    className="relative z-10 font-mono font-black leading-none bg-gradient-to-br from-cyan-300 via-purple-300 to-pink-400 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(0,240,255,0.35)]"
                  >
                    {initial}
                  </span>

                  {/* Subtle Moving Shine Highlight (GPU transform only) */}
                  {!effectsOff && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none z-20"
                      style={{
                        animation: "cf-avatar-shine 4.8s ease-in-out infinite",
                        animationPlayState: playState,
                      }}
                    />
                  )}
                </>
              )}

              {/* Cursor Glare Overlay (Desktop mouse only) */}
              <div
                ref={glareRef}
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none opacity-0 transition-opacity duration-200 z-20"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
