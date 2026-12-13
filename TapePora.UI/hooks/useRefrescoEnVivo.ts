"use client";

import { useEffect, useRef } from "react";

/** Default cadence for live refreshes: 15 seconds. */
export const DEFAULT_LIVE_REFRESH_MS = 15_000;

/**
 * Runs `refresh` every `intervalMs` while the tab is visible.
 *
 * - Skips ticks while `document.visibilityState === "hidden"`.
 * - Refreshes immediately when the tab becomes visible again.
 * - Never overlaps: a tick is ignored while a previous run is still in flight.
 * - Stops on unmount.
 */
export function useRefrescoEnVivo(
  refresh: () => void | Promise<void>,
  intervalMs: number = DEFAULT_LIVE_REFRESH_MS,
): void {
  const refreshRef = useRef(refresh);

  // Always call the latest callback without restarting the timer.
  useEffect(() => {
    refreshRef.current = refresh;
  });

  useEffect(() => {
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) return;

    let inFlight = false;
    let disposed = false;

    const run = async (): Promise<void> => {
      if (disposed || inFlight) return;
      if (document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        await refreshRef.current();
      } catch {
        // A failed tick is not fatal: the screen keeps the data it already shows.
      } finally {
        inFlight = false;
      }
    };

    const timer = window.setInterval(() => {
      void run();
    }, intervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [intervalMs]);
}
