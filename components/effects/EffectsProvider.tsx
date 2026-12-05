"use client";

import React, { useEffect, useRef, useState } from "react";
import { EffectsProviderInner, useEffects } from "./EffectsContext";
import { EffectsCanvas } from "./EffectsCanvas";

function ScrollProgressBar() {
  const { config } = useEffects();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!config.scrollAnimations || config.level === "off") return;

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setProgress(Math.min(100, Math.max(0, (scrollY / docHeight) * 100)));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [config.scrollAnimations, config.level]);

  if (!config.scrollAnimations || config.level === "off" || progress <= 0) return null;

  return (
    <div
      className="fixed top-0 left-0 h-[2.5px] z-50 pointer-events-none transition-[width] duration-75 bg-gradient-to-r from-forge-cyan via-forge-purple to-forge-magenta shadow-[0_0_8px_rgba(0,240,255,0.7)]"
      style={{ width: `${progress}%` }}
      aria-hidden="true"
    />
  );
}

function UIEffectsManager() {
  const { config, isReducedMotionSystem, isTouchDevice } = useEffects();
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (config.level === "off") return;

    let magneticButtonsCache: HTMLElement[] = Array.from(
      document.querySelectorAll<HTMLElement>("[data-magnetic], .btn-magnetic")
    );
    let mutationTimer: ReturnType<typeof setTimeout> | null = null;
    let domObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined" && document.body) {
      domObserver = new MutationObserver(() => {
        if (mutationTimer) return;
        mutationTimer = setTimeout(() => {
          mutationTimer = null;
          magneticButtonsCache = Array.from(
            document.querySelectorAll<HTMLElement>("[data-magnetic], .btn-magnetic")
          );
        }, 250);
      });
      domObserver.observe(document.body, { childList: true, subtree: true });
    }

    // 1. INTERACTIVE BACKGROUND & SPOTLIGHT CARDS LISTENER
    const handlePointerMove = (e: PointerEvent) => {
      if (rafIdRef.current) return;

      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;

        // Interactive background parallax variables (--bg-x, --bg-y)
        if (config.interactiveBg && !isTouchDevice) {
          const normX = (e.clientX / window.innerWidth - 0.5) * 2;
          const normY = (e.clientY / window.innerHeight - 0.5) * 2;
          document.documentElement.style.setProperty("--bg-x", `${(normX * 12).toFixed(1)}px`);
          document.documentElement.style.setProperty("--bg-y", `${(normY * 12).toFixed(1)}px`);
        }

        // Spotlight effect on hover cards
        if (config.spotlightCards) {
          const target = e.target as HTMLElement | null;
          const card = target?.closest(".spotlight-card, [data-spotlight], .problem-card, .glass-panel, .glass-card") as HTMLElement | null;
          if (card) {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty("--mx", `${x.toFixed(1)}px`);
            card.style.setProperty("--my", `${y.toFixed(1)}px`);
          }
        }

        // Magnetic effect on primary CTA buttons (uses cached list instead of per-frame DOM query)
        if (config.magneticButtons && !isTouchDevice && !isReducedMotionSystem) {
          magneticButtonsCache.forEach((btn) => {
            const rect = btn.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const distX = e.clientX - centerX;
            const distY = e.clientY - centerY;
            const dist = Math.hypot(distX, distY);
            const radius = 80;

            if (dist < radius) {
              const pull = (1 - dist / radius);
              const maxOffset = 8;
              const moveX = (distX / radius) * maxOffset * pull;
              const moveY = (distY / radius) * maxOffset * pull;
              btn.style.transform = `translate3d(${moveX.toFixed(1)}px, ${moveY.toFixed(1)}px, 0)`;
              btn.style.transition = "transform 0.1s ease-out";
            } else if (btn.style.transform && btn.style.transform !== "translate3d(0px, 0px, 0px)") {
              btn.style.transform = "translate3d(0px, 0px, 0px)";
              btn.style.transition = "transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
            }
          });
        }
      });
    };

    // 2. 3D TILT WITH GLARE ON PROBLEM CARDS
    const handleTiltPointerMove = (e: MouseEvent) => {
      if (isTouchDevice || isReducedMotionSystem || !config.spotlightCards) return;
      const target = e.target as HTMLElement | null;
      const tiltCard = target?.closest("[data-tilt], .tilt-card") as HTMLElement | null;
      if (!tiltCard) return;

      const rect = tiltCard.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Max 8 degrees tilt
      const maxTilt = 8;
      const rotateX = -((y - centerY) / centerY) * maxTilt;
      const rotateY = ((x - centerX) / centerX) * maxTilt;

      tiltCard.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`;
      tiltCard.style.transition = "transform 0.08s ease-out";
    };

    const handleTiltPointerLeave = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tiltCard = target?.closest("[data-tilt], .tilt-card") as HTMLElement | null;
      if (!tiltCard) return;
      tiltCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      tiltCard.style.transition = "transform 0.4s ease-out";
    };

    // 3. SCROLL REVEAL OBSERVER
    let observer: IntersectionObserver | null = null;
    if (config.scrollAnimations && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("revealed");
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
      );

      document.querySelectorAll("[data-reveal], .reveal-on-scroll").forEach((el) => {
        observer?.observe(el);
      });
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mousemove", handleTiltPointerMove, { passive: true });
    document.addEventListener("mouseout", handleTiltPointerLeave, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mousemove", handleTiltPointerMove);
      document.removeEventListener("mouseout", handleTiltPointerLeave);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (mutationTimer) clearTimeout(mutationTimer);
      if (domObserver) domObserver.disconnect();
      if (observer) observer.disconnect();
    };
  }, [config, isReducedMotionSystem, isTouchDevice]);

  return null;
}

export function EffectsProvider({ children }: { children: React.ReactNode }) {
  return (
    <EffectsProviderInner>
      <ScrollProgressBar />
      <UIEffectsManager />
      <EffectsCanvas />
      {children}
    </EffectsProviderInner>
  );
}
