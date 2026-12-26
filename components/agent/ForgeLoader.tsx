"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const ForgeWidget = dynamic(
  () => import("./ForgeWidget").then((mod) => mod.ForgeWidget),
  { ssr: false }
);

const EXCLUDED_ROUTES = ["/sign-in", "/account", "/admin", "/privacy", "/terms"];

/**
 * Defers loading the Forge assistant until after first paint and browser idle
 * so the initial page bundle and main thread stay completely unblocked.
 */
export function ForgeLoader() {
  const pathname = usePathname() || "/";
  const [ready, setReady] = useState(false);

  const excluded = EXCLUDED_ROUTES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (ready || excluded) return;

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(() => setReady(true), { timeout: 1800 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timer = window.setTimeout(() => setReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, [ready, excluded]);

  if (!ready || excluded) return null;
  return <ForgeWidget />;
}
