"use client";

import { useState, useRef, useEffect } from "react";
import { Wand2, X, RotateCcw, Check, Sparkles, Sliders, Zap, Info } from "lucide-react";
import { useEffects } from "./EffectsContext";
import { EffectsLevel } from "./types";

export function EffectsMenu() {
  const {
    config,
    updateConfig,
    setLevel,
    resetToDefaults,
    fps,
    isReducedMotionSystem,
    isTouchDevice,
  } = useEffects();

  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close menu on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const levelOptions: { id: EffectsLevel; label: string; desc: string }[] = [
    { id: "off", label: "Off", desc: "No animations" },
    { id: "light", label: "Light", desc: "Minimal & battery safe" },
    { id: "full", label: "Full", desc: "Full cyberpunk immersion" },
  ];

  const toggles = [
    {
      key: "cometTail" as const,
      label: "Comet Tail",
      desc: "Neon cursor line",
      disabled: isTouchDevice,
    },
    {
      key: "clickRipple" as const,
      label: "Click Ripple & Sparks",
      desc: "Reactive click bursts",
      disabled: false,
    },
    {
      key: "customCursor" as const,
      label: "Custom Cursor Ring",
      desc: "Smooth trailing ring & element morph",
      disabled: isTouchDevice,
    },
    {
      key: "stardust" as const,
      label: "Stardust",
      desc: "Floating particles on fast motion",
      disabled: isTouchDevice,
    },
    {
      key: "spotlightCards" as const,
      label: "Spotlight Cards",
      desc: "Radial glow & 3D tilt on hover",
      disabled: false,
    },
    {
      key: "magneticButtons" as const,
      label: "Magnetic Buttons",
      desc: "Cursor magnetic attraction on CTAs",
      disabled: isTouchDevice,
    },
    {
      key: "interactiveBg" as const,
      label: "Interactive Background",
      desc: "Subtle parallax grid & aurora field",
      disabled: isTouchDevice,
    },
    {
      key: "scrollAnimations" as const,
      label: "Scroll Animations",
      desc: "Top progress bar & reveal animations",
      disabled: false,
    },
  ];

  return (
    <div className="relative inline-block">
      {/* Navbar Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="Visual effects settings"
        title={`Visual Effects: ${config.level.toUpperCase()} (Click to customize)`}
        className={`relative inline-flex items-center justify-center w-9 h-9 min-w-[44px] min-h-[44px] rounded-lg border transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan ${
          config.level !== "off"
            ? "border-forge-cyan/40 bg-forge-cyan/10 text-forge-cyan shadow-sm hover:bg-forge-cyan/20"
            : "border-surface-border bg-surface/50 text-slate-500 hover:text-slate-800 dark:hover:text-gray-200 hover:bg-surface-secondary"
        }`}
      >
        <Wand2
          className={`w-4 h-4 transition-transform duration-300 ${
            config.level !== "off"
              ? "scale-110 drop-shadow-[0_0_8px_rgba(0,240,255,0.7)] group-hover:rotate-12"
              : "opacity-60"
          }`}
        />
        {config.level !== "off" && (
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-forge-cyan animate-pulse" />
        )}
      </button>

      {/* Effects Popover Menu */}
      {isOpen && (
        <div
          ref={menuRef}
          role="dialog"
          aria-label="Visual Effects Settings"
          className="absolute right-0 mt-2.5 w-80 sm:w-88 rounded-2xl border border-forge-cyan/30 bg-surface/95 backdrop-blur-2xl shadow-2xl p-4 text-slate-900 dark:text-white z-50 animate-in fade-in zoom-in-95 duration-150 space-y-4"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-forge-cyan/15 border border-forge-cyan/30 flex items-center justify-center text-forge-cyan">
                <Wand2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-mono text-xs font-bold tracking-tight">Visual Effects</h3>
                <p className="text-[10px] text-slate-500 dark:text-gray-400">Cyberpunk immersion &amp; animations</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-gray-200 hover:bg-surface-secondary transition-colors"
              aria-label="Close effects menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Master Level Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono text-slate-600 dark:text-gray-300 font-semibold uppercase tracking-wider">
                Preset Level
              </span>
              <span className="text-[10px] font-mono text-forge-cyan font-bold uppercase">
                {config.level}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-secondary/80 border border-surface-border">
              {levelOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLevel(opt.id)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-mono font-semibold transition-all duration-150 flex flex-col items-center justify-center min-h-[36px] ${
                    config.level === opt.id
                      ? "bg-forge-cyan text-slate-950 font-bold shadow-neon-cyan"
                      : "text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-surface/50"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Reduced Motion Note if active */}
          {isReducedMotionSystem && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-sans text-amber-700 dark:text-amber-400 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                System reduced motion is detected. You can override and enable effects anytime above.
              </span>
            </div>
          )}

          {/* Individual Switches */}
          <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
            <span className="text-[10px] font-mono text-slate-500 dark:text-gray-400 uppercase tracking-wider block mb-1">
              Custom Controls
            </span>

            {toggles.map((t) => {
              const active = config[t.key];
              return (
                <div
                  key={t.key}
                  className={`flex items-center justify-between py-1.5 px-2 rounded-lg transition-colors ${
                    t.disabled ? "opacity-50 pointer-events-none" : "hover:bg-surface-secondary/60"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-mono font-medium text-slate-800 dark:text-gray-200 truncate">
                      {t.label}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-gray-400 truncate">
                      {t.disabled ? "Touch / mobile disabled" : t.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    disabled={t.disabled}
                    onClick={() => updateConfig({ [t.key]: !active })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan ${
                      active ? "bg-forge-cyan" : "bg-slate-300 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        active ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer Info & Reset */}
          <div className="pt-2.5 border-t border-surface-border flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-gray-400">
              <Zap className="w-3.5 h-3.5 text-forge-cyan" />
              <span>GPU Accelerated</span>
            </div>

            <button
              type="button"
              onClick={resetToDefaults}
              className="flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white transition-colors py-1 px-2 rounded hover:bg-surface-secondary"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
