"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export function MouseTrailToggle() {
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setMounted(true);
    const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!hasFinePointer) {
      setEnabled(false);
      return;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isLowEnd =
      typeof navigator !== "undefined" &&
      ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        ((navigator as any).deviceMemory && (navigator as any).deviceMemory <= 4));

    try {
      const saved = localStorage.getItem("codeforge_mouse_trail_enabled");
      if (saved !== null) {
        setEnabled(saved === "true");
      } else {
        setEnabled(!prefersReducedMotion && !isLowEnd);
      }
    } catch {
      setEnabled(!prefersReducedMotion && !isLowEnd);
    }
  }, []);

  const handleToggle = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem("codeforge_mouse_trail_enabled", String(next));
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("codeforge_mouse_trail_change", { detail: next })
      );
    }
  };

  if (!mounted) {
    return <div className="w-9 h-9 min-w-[44px] min-h-[44px]" />;
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Mouse trail on/off"
      title={`Mouse trail: ${enabled ? "ON" : "OFF"} (click to toggle)`}
      className={`relative inline-flex items-center justify-center w-9 h-9 min-w-[44px] min-h-[44px] rounded-lg border transition-all duration-200 group ${
        enabled
          ? "border-forge-cyan/40 bg-forge-cyan/10 text-forge-cyan shadow-sm hover:bg-forge-cyan/20"
          : "border-surface-border bg-surface/50 text-slate-500 hover:text-slate-800 dark:hover:text-gray-200 hover:bg-surface-secondary"
      }`}
    >
      <Sparkles
        className={`w-4 h-4 transition-transform duration-300 ${
          enabled ? "scale-110 drop-shadow-[0_0_8px_rgba(0,240,255,0.7)]" : "opacity-60"
        }`}
      />
      {enabled && (
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-forge-cyan animate-pulse" />
      )}
    </button>
  );
}
