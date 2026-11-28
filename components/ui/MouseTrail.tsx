"use client";

import { useEffect, useRef, useState } from "react";

interface TrailPoint {
  x: number;
  y: number;
  createdAt: number;
  isDimmed: boolean;
}

const MAX_POINTS = 28;
const POINT_LIFETIME = 350; // ms

export function MouseTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<TrailPoint[]>([]);
  const isLoopRunningRef = useRef(false);
  const animFrameIdRef = useRef<number | null>(null);
  const isEnabledRef = useRef(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check device capability
    const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!hasFinePointer) {
      // Touch screen - do not run mouse trail
      isEnabledRef.current = false;
      return;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isLowEnd =
      typeof navigator !== "undefined" &&
      ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        ((navigator as any).deviceMemory && (navigator as any).deviceMemory <= 4));

    // Read stored user preference
    try {
      const stored = localStorage.getItem("codeforge_mouse_trail_enabled");
      if (stored !== null) {
        isEnabledRef.current = stored === "true";
      } else {
        isEnabledRef.current = !prefersReducedMotion && !isLowEnd;
      }
    } catch {
      isEnabledRef.current = !prefersReducedMotion && !isLowEnd;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) return;

    // Handle canvas dimensions with DPI capping at 2
    const updateCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateCanvasSize();
    window.addEventListener("resize", updateCanvasSize, { passive: true });

    // Render loop
    const render = (now: number) => {
      if (!isEnabledRef.current || document.hidden) {
        pointsRef.current = [];
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        isLoopRunningRef.current = false;
        return;
      }

      // Filter expired points
      const points = pointsRef.current.filter((p) => now - p.createdAt < POINT_LIFETIME);
      pointsRef.current = points;

      if (points.length < 2) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        if (points.length === 0) {
          isLoopRunningRef.current = false;
          return; // STOP LOOP: Zero CPU/GPU usage when idle!
        }
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const isDark = document.documentElement.classList.contains("dark");

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];

        // Progress from tail (0) to head (1)
        const progress = i / (points.length - 1);
        const age = now - p2.createdAt;
        const fade = Math.max(0, 1 - age / POINT_LIFETIME);

        // Opacity: Dim inside code editor and text inputs (15%)
        const maxAlpha = (p2.isDimmed ? 0.15 : 0.85) * fade;
        if (maxAlpha <= 0.01) continue;

        // Line width diminishes towards tail
        const lineWidth = Math.max(0.5, progress * 4);
        ctx.lineWidth = lineWidth;

        // Interpolate colors: Cyan -> Purple -> Pink
        let strokeColor: string;
        let shadowColor: string;

        if (isDark) {
          if (progress < 0.5) {
            // Cyan to Purple
            const t = progress / 0.5;
            const r = Math.round(0 * (1 - t) + 157 * t);
            const g = Math.round(240 * (1 - t) + 0 * t);
            const b = 255;
            strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha})`;
            shadowColor = `rgba(0, 240, 255, ${maxAlpha * 0.6})`;
          } else {
            // Purple to Pink
            const t = (progress - 0.5) / 0.5;
            const r = Math.round(157 * (1 - t) + 255 * t);
            const g = 0;
            const b = Math.round(255 * (1 - t) + 122 * t);
            strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha})`;
            shadowColor = `rgba(255, 0, 122, ${maxAlpha * 0.6})`;
          }
          ctx.shadowBlur = p2.isDimmed ? 0 : 6;
          ctx.shadowColor = shadowColor;
        } else {
          // Light mode: deeper tones with slightly stronger definition
          if (progress < 0.5) {
            const t = progress / 0.5;
            const r = Math.round(2 * (1 - t) + 124 * t);
            const g = Math.round(132 * (1 - t) + 58 * t);
            const b = Math.round(199 * (1 - t) + 237 * t);
            strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha * 0.9})`;
            shadowColor = `rgba(2, 132, 199, ${maxAlpha * 0.4})`;
          } else {
            const t = (progress - 0.5) / 0.5;
            const r = Math.round(124 * (1 - t) + 190 * t);
            const g = Math.round(58 * (1 - t) + 24 * t);
            const b = Math.round(237 * (1 - t) + 93 * t);
            strokeColor = `rgba(${r}, ${g}, ${b}, ${maxAlpha * 0.9})`;
            shadowColor = `rgba(190, 24, 93, ${maxAlpha * 0.4})`;
          }
          ctx.shadowBlur = p2.isDimmed ? 0 : 3;
          ctx.shadowColor = shadowColor;
        }

        ctx.strokeStyle = strokeColor;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    // Mouse pointer listener
    const handlePointerMove = (e: MouseEvent) => {
      if (!isEnabledRef.current) return;

      const target = e.target as HTMLElement | null;
      const isDimmed = !!target?.closest(
        ".cm-editor, .cm-scroller, input, textarea, select, [contenteditable='true']"
      );

      pointsRef.current.push({
        x: e.clientX,
        y: e.clientY,
        createdAt: performance.now(),
        isDimmed,
      });

      if (pointsRef.current.length > MAX_POINTS) {
        pointsRef.current.shift();
      }

      if (!isLoopRunningRef.current) {
        isLoopRunningRef.current = true;
        animFrameIdRef.current = requestAnimationFrame(render);
      }
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });

    // Handle toggle event from navbar
    const handleToggleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<boolean>;
      const enabled = customEvent.detail;
      isEnabledRef.current = enabled;
      if (!enabled) {
        pointsRef.current = [];
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        if (animFrameIdRef.current) {
          cancelAnimationFrame(animFrameIdRef.current);
        }
        isLoopRunningRef.current = false;
      }
    };

    window.addEventListener("codeforge_mouse_trail_change", handleToggleEvent);

    // Stop loop when tab is hidden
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

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("resize", updateCanvasSize);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("codeforge_mouse_trail_change", handleToggleEvent);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, []);

  if (!mounted) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-30 block w-full h-full"
      style={{ touchAction: "none" }}
      aria-hidden="true"
    />
  );
}
