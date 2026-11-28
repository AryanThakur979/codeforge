"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { EffectsConfig, EffectsContextValue, EffectsLevel } from "./types";

const STORAGE_KEY = "cf-fx-v2";

const DEFAULT_FULL: EffectsConfig = {
  level: "full",
  cometTail: true,
  clickRipple: true,
  customCursor: false, // Default custom cursor ring off so native cursor is standard, but user can turn it on in menu
  stardust: true,
  spotlightCards: true,
  magneticButtons: true,
  interactiveBg: true,
  scrollAnimations: true,
};

const DEFAULT_LIGHT: EffectsConfig = {
  level: "light",
  cometTail: false,
  clickRipple: true,
  customCursor: false,
  stardust: false,
  spotlightCards: true,
  magneticButtons: false,
  interactiveBg: false,
  scrollAnimations: true,
};

const DEFAULT_OFF: EffectsConfig = {
  level: "off",
  cometTail: false,
  clickRipple: false,
  customCursor: false,
  stardust: false,
  spotlightCards: false,
  magneticButtons: false,
  interactiveBg: false,
  scrollAnimations: false,
};

const EffectsContext = createContext<EffectsContextValue | null>(null);

export function EffectsProviderInner({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<EffectsConfig>(DEFAULT_FULL);
  const [fps, setFps] = useState(60);
  const [isReducedMotionSystem, setIsReducedMotionSystem] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isDegradedForPerformance, setIsDegradedForPerformance] = useState(false);
  const initializedRef = useRef(false);

  // Initialize from system conditions & localStorage
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    if (typeof window === "undefined") return;

    // Detect conditions
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setIsReducedMotionSystem(prefersReducedMotion);

    // Only classify as purely touch if hover is NOT supported and maxTouchPoints > 0
    const isPureTouch = !window.matchMedia("(hover: hover)").matches && navigator.maxTouchPoints > 0;
    setIsTouchDevice(isPureTouch);

    // Check ?fx=force debug param
    const isForced = window.location.search.includes("fx=force");

    if (isForced) {
      const forcedConfig: EffectsConfig = {
        level: "full",
        cometTail: true,
        clickRipple: true,
        customCursor: true,
        stardust: true,
        spotlightCards: true,
        magneticButtons: true,
        interactiveBg: true,
        scrollAnimations: true,
      };
      setConfig(forcedConfig);
      console.log("%c[CodeForge Effects] ⚡ ?fx=force active! All effects forced ON.", "color: #00f0ff; font-weight: bold;", {
        prefersReducedMotion,
        isPureTouch,
        hardwareConcurrency: navigator.hardwareConcurrency,
        devicePixelRatio: window.devicePixelRatio,
        config: forcedConfig,
      });
      return;
    }

    // Read stored user preference
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as EffectsConfig;
        if (parsed && typeof parsed.level === "string") {
          setConfig(parsed);
          return;
        }
      }
    } catch (err) {
      console.warn("[CodeForge Effects] Failed reading localStorage:", err);
    }

    // Default heuristics if nothing stored
    if (prefersReducedMotion) {
      setConfig(DEFAULT_OFF);
    } else if (isPureTouch) {
      setConfig(DEFAULT_LIGHT);
    } else {
      setConfig(DEFAULT_FULL);
    }
  }, []);

  // Save changes to localStorage
  const saveConfig = useCallback((newConfig: EffectsConfig) => {
    setConfig(newConfig);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
    } catch {}
  }, []);

  const updateConfig = useCallback((patch: Partial<EffectsConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      // If toggled individually, keep level or set to appropriate level
      const allTrue = next.cometTail && next.clickRipple && next.stardust && next.spotlightCards && next.magneticButtons && next.scrollAnimations;
      const allFalse = !next.cometTail && !next.clickRipple && !next.stardust && !next.spotlightCards && !next.magneticButtons && !next.scrollAnimations && !next.interactiveBg;
      if (allTrue) next.level = "full";
      else if (allFalse) next.level = "off";
      else next.level = "light";

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const setLevel = useCallback((level: EffectsLevel) => {
    let next: EffectsConfig;
    if (level === "off") {
      next = { ...DEFAULT_OFF };
    } else if (level === "light") {
      next = { ...DEFAULT_LIGHT };
    } else {
      next = { ...DEFAULT_FULL };
    }
    saveConfig(next);
  }, [saveConfig]);

  const resetToDefaults = useCallback(() => {
    const isPureTouch = !window.matchMedia("(hover: hover)").matches && navigator.maxTouchPoints > 0;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let next: EffectsConfig;
    if (prefersReducedMotion) {
      next = { ...DEFAULT_OFF };
    } else if (isPureTouch) {
      next = { ...DEFAULT_LIGHT };
    } else {
      next = { ...DEFAULT_FULL };
    }
    saveConfig(next);
  }, [saveConfig]);

  return (
    <EffectsContext.Provider
      value={{
        config,
        updateConfig,
        setLevel,
        resetToDefaults,
        fps,
        isReducedMotionSystem,
        isTouchDevice,
        isDegradedForPerformance,
      }}
    >
      {children}
    </EffectsContext.Provider>
  );
}

export function useEffects() {
  const ctx = useContext(EffectsContext);
  if (!ctx) {
    throw new Error("useEffects must be used within an EffectsProvider");
  }
  return ctx;
}
