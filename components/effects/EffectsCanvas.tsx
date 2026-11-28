"use client";

import { useEffect, useRef } from "react";
import { useEffects } from "./EffectsContext";

interface TrailPoint {
  x: number;
  y: number;
  time: number;
  isDimmed: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  gravity: number;
  kind: "spark" | "stardust";
}

interface ClickRipple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const TRAIL_MAX_POINTS = 24;
const TRAIL_LIFETIME = 400; // ms
const PARTICLE_POOL_SIZE = 150;
const RIPPLE_POOL_SIZE = 10;

export function EffectsCanvas() {
  const { config } = useEffects();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // References for render loop state
  const isLoopRunningRef = useRef(false);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Cursor state
  const mousePosRef = useRef({ x: -100, y: -100, isVisible: false, isDimmed: false });
  const ringPosRef = useRef({ x: -100, y: -100, radius: 14, targetRadius: 14, isHovering: false, isText: false, isDown: false });
  const lastMousePosRef = useRef({ x: -100, y: -100, time: 0 });

  // Ring buffer for trail points
  const pointsRef = useRef<TrailPoint[]>([]);

  // Particle pool (pre-allocated to avoid GC churn)
  const particlePoolRef = useRef<Particle[]>([]);
  const ripplePoolRef = useRef<ClickRipple[]>([]);

  // Initialize object pools once
  useEffect(() => {
    if (particlePoolRef.current.length === 0) {
      const pool: Particle[] = [];
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        pool.push({
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          size: 2,
          alpha: 1,
          decay: 0.02,
          color: "#00f0ff",
          gravity: 0,
          kind: "spark",
        });
      }
      particlePoolRef.current = pool;
    }

    if (ripplePoolRef.current.length === 0) {
      const ripples: ClickRipple[] = [];
      for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
        ripples.push({
          active: false,
          x: 0,
          y: 0,
          radius: 0,
          maxRadius: 40,
          alpha: 1,
          color: "#00f0ff",
        });
      }
      ripplePoolRef.current = ripples;
    }
  }, []);

  // Main canvas setup and rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) return;

    // Handle canvas sizing with devicePixelRatio capped at 2
    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    window.addEventListener("resize", updateSize, { passive: true });

    // Spawn a spark particle from pool
    const spawnSpark = (x: number, y: number, color: string, speed = 3, gravity = 0.12) => {
      const pool = particlePoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) {
          p.active = true;
          p.x = x;
          p.y = y;
          const angle = Math.random() * Math.PI * 2;
          const v = 0.5 + Math.random() * speed;
          p.vx = Math.cos(angle) * v;
          p.vy = Math.sin(angle) * v - (gravity > 0 ? 1.5 : 0);
          p.size = 1.5 + Math.random() * 2.5;
          p.alpha = 1;
          p.decay = 0.02 + Math.random() * 0.03;
          p.color = color;
          p.gravity = gravity;
          p.kind = "spark";
          break;
        }
      }
    };

    // Spawn stardust particle from pool
    const spawnStardust = (x: number, y: number, color: string) => {
      const pool = particlePoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) {
          p.active = true;
          p.x = x + (Math.random() - 0.5) * 10;
          p.y = y + (Math.random() - 0.5) * 10;
          p.vx = (Math.random() - 0.5) * 0.8;
          p.vy = -0.5 - Math.random() * 0.8; // Drifts upward
          p.size = 1 + Math.random() * 1.5;
          p.alpha = 0.8;
          p.decay = 0.025 + Math.random() * 0.02;
          p.color = color;
          p.gravity = -0.02; // Float
          p.kind = "stardust";
          break;
        }
      }
    };

    // Spawn click ripple from pool
    const spawnRipple = (x: number, y: number, color: string) => {
      const pool = ripplePoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const r = pool[i];
        if (!r.active) {
          r.active = true;
          r.x = x;
          r.y = y;
          r.radius = 4;
          r.maxRadius = 38;
          r.alpha = 0.8;
          r.color = color;
          break;
        }
      }
    };

    // Wake up animation loop
    const startLoop = () => {
      if (!isLoopRunningRef.current && !document.hidden && config.level !== "off") {
        isLoopRunningRef.current = true;
        lastTimeRef.current = performance.now();
        animFrameIdRef.current = requestAnimationFrame(render);
      }
    };

    // Master render loop
    const render = (now: number) => {
      if (config.level === "off" || document.hidden) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        isLoopRunningRef.current = false;
        return;
      }

      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let hasActiveElements = false;

      // 1. RENDER COMET TAIL
      if (config.cometTail) {
        // Filter out expired points
        const points = pointsRef.current.filter((p) => now - p.time < TRAIL_LIFETIME);
        pointsRef.current = points;

        if (points.length >= 2) {
          hasActiveElements = true;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];

            const progress = i / (points.length - 1); // 0 (tail) to 1 (head)
            const age = now - p2.time;
            const fade = Math.max(0, 1 - age / TRAIL_LIFETIME);

            // If in code editor or text input, reduce opacity to 15%
            const maxAlpha = (p2.isDimmed ? 0.15 : 0.85) * fade;
            if (maxAlpha <= 0.01) continue;

            // Width tapers toward tail
            const lineWidth = Math.max(0.6, progress * 4.2);
            ctx.lineWidth = lineWidth;

            // Gradient color interpolation: Cyan -> Purple -> Pink
            let strokeColor: string;
            let glowColor: string;

            if (isDark) {
              if (progress < 0.5) {
                const t = progress / 0.5;
                const r = Math.round(0 * (1 - t) + 157 * t);
                const g = Math.round(240 * (1 - t) + 0 * t);
                strokeColor = `rgba(${r}, ${g}, 255, ${maxAlpha})`;
                glowColor = `rgba(0, 240, 255, ${maxAlpha * 0.5})`;
              } else {
                const t = (progress - 0.5) / 0.5;
                const r = Math.round(157 * (1 - t) + 255 * t);
                const b = Math.round(255 * (1 - t) + 122 * t);
                strokeColor = `rgba(${r}, 0, ${b}, ${maxAlpha})`;
                glowColor = `rgba(255, 0, 122, ${maxAlpha * 0.5})`;
              }
              ctx.shadowBlur = p2.isDimmed ? 0 : 5;
              ctx.shadowColor = glowColor;
            } else {
              // Light mode: deeper tones
              if (progress < 0.5) {
                const t = progress / 0.5;
                const r = Math.round(2 * (1 - t) + 124 * t);
                const g = Math.round(132 * (1 - t) + 58 * t);
                const b = Math.round(199 * (1 - t) + 237 * t);
                strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha * 0.9})`;
                glowColor = `rgba(2, 132, 199, ${maxAlpha * 0.3})`;
              } else {
                const t = (progress - 0.5) / 0.5;
                const r = Math.round(124 * (1 - t) + 190 * t);
                const g = Math.round(58 * (1 - t) + 24 * t);
                const b = Math.round(237 * (1 - t) + 93 * t);
                strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha * 0.9})`;
                glowColor = `rgba(190, 24, 93, ${maxAlpha * 0.3})`;
              }
              ctx.shadowBlur = p2.isDimmed ? 0 : 3;
              ctx.shadowColor = glowColor;
            }

            ctx.strokeStyle = strokeColor;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      // 2. RENDER CLICK RIPPLES
      if (config.clickRipple) {
        const ripples = ripplePoolRef.current;
        for (let i = 0; i < ripples.length; i++) {
          const r = ripples[i];
          if (!r.active) continue;

          hasActiveElements = true;
          r.radius += 2.2;
          r.alpha -= 0.04;

          if (r.alpha <= 0 || r.radius >= r.maxRadius) {
            r.active = false;
            continue;
          }

          ctx.shadowBlur = 4;
          ctx.shadowColor = r.color;
          ctx.strokeStyle = r.color.replace(")", `, ${r.alpha})`).replace("rgb", "rgba");
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 3. RENDER PARTICLES (SPARKS & STARDUST)
      const particles = particlePoolRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.active) continue;

        hasActiveElements = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          p.active = false;
          continue;
        }

        ctx.shadowBlur = p.kind === "stardust" ? 3 : 5;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color.includes("rgba")
          ? p.color
          : `${p.color}${Math.floor(p.alpha * 255).toString(16).padStart(2, "0")}`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. RENDER CUSTOM CURSOR (DOT + SMOOTH TRAILING RING)
      if (config.customCursor && mousePosRef.current.isVisible) {
        hasActiveElements = true;
        const mp = mousePosRef.current;
        const rp = ringPosRef.current;

        // Smooth Lerp towards target position
        rp.x += (mp.x - rp.x) * 0.22;
        rp.y += (mp.y - rp.y) * 0.22;
        rp.radius += (rp.targetRadius - rp.radius) * 0.25;

        // Reset shadow
        ctx.shadowBlur = 0;

        if (rp.isText) {
          // Morph into thin vertical beam over inputs
          ctx.fillStyle = isDark ? "rgba(0, 240, 255, 0.7)" : "rgba(2, 132, 199, 0.7)";
          ctx.fillRect(rp.x - 1, rp.y - 9, 2, 18);
        } else {
          // Outer Trailing Ring
          ctx.strokeStyle = isDark
            ? rp.isHovering
              ? "rgba(0, 240, 255, 0.9)"
              : "rgba(0, 240, 255, 0.45)"
            : rp.isHovering
            ? "rgba(2, 132, 199, 0.9)"
            : "rgba(2, 132, 199, 0.45)";
          ctx.lineWidth = rp.isHovering ? 2 : 1.5;

          ctx.beginPath();
          ctx.arc(rp.x, rp.y, Math.max(4, rp.radius), 0, Math.PI * 2);
          ctx.stroke();

          // Subtle glow fill when hovering clickable elements
          if (rp.isHovering) {
            ctx.fillStyle = isDark ? "rgba(0, 240, 255, 0.08)" : "rgba(2, 132, 199, 0.08)";
            ctx.fill();
          }

          // Center Solid Dot
          ctx.fillStyle = isDark ? "#00f0ff" : "#0284c7";
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Auto-pause when idle to save 100% CPU/GPU
      if (!hasActiveElements && pointsRef.current.length === 0) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        isLoopRunningRef.current = false;
        return;
      }

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    // Pointer Move handler
    const handlePointerMove = (e: PointerEvent) => {
      // Do not run cursor trail on touch pointers unless fine
      if (e.pointerType === "touch" && config.level !== "full") return;

      const target = e.target as HTMLElement | null;
      const isDimmed = !!target?.closest(
        ".cm-editor, .cm-scroller, input, textarea, select, [contenteditable='true']"
      );
      const isClickable = !!target?.closest(
        "button, a, [role='button'], input[type='submit'], summary, .clickable"
      );
      const isText = !!target?.closest("input, textarea, [contenteditable='true']");

      mousePosRef.current = {
        x: e.clientX,
        y: e.clientY,
        isVisible: true,
        isDimmed,
      };

      const rp = ringPosRef.current;
      rp.isHovering = isClickable;
      rp.isText = isText;
      rp.targetRadius = isClickable ? 22 : rp.isDown ? 9 : 14;

      // Add to comet trail
      if (config.cometTail) {
        pointsRef.current.push({
          x: e.clientX,
          y: e.clientY,
          time: performance.now(),
          isDimmed,
        });

        if (pointsRef.current.length > TRAIL_MAX_POINTS) {
          pointsRef.current.shift();
        }
      }

      // Check velocity for stardust emission
      if (config.stardust && !isDimmed) {
        const now = performance.now();
        const dt = now - lastMousePosRef.current.time;
        if (dt > 16) {
          const dx = e.clientX - lastMousePosRef.current.x;
          const dy = e.clientY - lastMousePosRef.current.y;
          const dist = Math.hypot(dx, dy);

          // Fast cursor movement (> 18px per 16ms) emits stardust
          if (dist > 18 && lastMousePosRef.current.x > 0) {
            const isDark = document.documentElement.classList.contains("dark");
            const colors = isDark
              ? ["#00f0ff", "#9d00ff", "#ff007a", "#38bdf8"]
              : ["#0284c7", "#7c3aed", "#be185d", "#0ea5e9"];
            const color = colors[Math.floor(Math.random() * colors.length)];
            spawnStardust(e.clientX, e.clientY, color);
          }

          lastMousePosRef.current = { x: e.clientX, y: e.clientY, time: now };
        }
      }

      startLoop();
    };

    // Pointer Down handler
    const handlePointerDown = (e: PointerEvent) => {
      ringPosRef.current.isDown = true;
      ringPosRef.current.targetRadius = 9;

      if (!config.clickRipple) return;

      const target = e.target as HTMLElement | null;
      const isDimmed = !!target?.closest(".cm-editor, input, textarea");
      if (isDimmed) return;

      const isDark = document.documentElement.classList.contains("dark");
      const isRunOrSubmit = !!target?.closest("button")?.textContent?.match(/run|submit|eval/i);

      let rippleColor = isDark ? "#00f0ff" : "#0284c7";
      let sparkColors = isDark
        ? ["#00f0ff", "#9d00ff", "#ff007a"]
        : ["#0284c7", "#7c3aed", "#be185d"];

      if (isRunOrSubmit) {
        // Special celebratory green/gold sparks for Run and Submit!
        rippleColor = isDark ? "#10b981" : "#059669";
        sparkColors = ["#10b981", "#34d399", "#fbbf24", "#00f0ff"];
      }

      spawnRipple(e.clientX, e.clientY, rippleColor);

      // Burst of 10 sparks
      const sparkCount = 10;
      for (let i = 0; i < sparkCount; i++) {
        const color = sparkColors[i % sparkColors.length];
        spawnSpark(e.clientX, e.clientY, color, isRunOrSubmit ? 4.5 : 3.2);
      }

      startLoop();
    };

    // Pointer Up handler
    const handlePointerUp = () => {
      ringPosRef.current.isDown = false;
      ringPosRef.current.targetRadius = ringPosRef.current.isHovering ? 22 : 14;
      startLoop();
    };

    // Pointer Leave window
    const handlePointerLeave = () => {
      mousePosRef.current.isVisible = false;
    };

    // Visibility change handler
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pointsRef.current = [];
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        if (animFrameIdRef.current) {
          cancelAnimationFrame(animFrameIdRef.current);
        }
        isLoopRunningRef.current = false;
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Initial wake-up check
    startLoop();

    return () => {
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [config]);

  if (config.level === "off") return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-40 block w-full h-full"
      style={{ touchAction: "none" }}
      aria-hidden="true"
    />
  );
}
