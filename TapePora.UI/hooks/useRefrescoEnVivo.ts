"use client";

import { useEffect, useRef } from "react";

/** Default cadence for live refreshes: 10 seconds. */
export const DEFAULT_LIVE_REFRESH_MS = 10_000;

/**
 * Runs `refresh` every `intervalMs` while the tab is visible.
 *
 * - Skips ticks while `document.visibilityState === "hidden"`.
 * - Refreshes immediately when the tab becomes visible again, when the window
 *   regains focus, when the page is restored from the back/forward cache and
 *   when the connection comes back.
 * - Never overlaps: a tick is ignored while a previous run is still in flight.
 * - Stops on unmount.
 */
export function useRefrescoEnVivo(
  refresh: () => void | Promise<void>,
  intervalMs: number = DEFAULT_LIVE_REFRESH_MS,
  opciones: { inmediato?: boolean; enSegundoPlano?: boolean } = {},
): void {
  const refreshRef = useRef(refresh);
  const inmediatoRef = useRef(opciones.inmediato === true);
  const segundoPlanoRef = useRef(opciones.enSegundoPlano === true);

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
      // Screens that warn the person (the neighbour's own reports) keep checking in
      // the background so a system notification can still fire.
      if (document.visibilityState === "hidden" && !segundoPlanoRef.current) return;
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

    const alVolverALaVentana = (): void => {
      void run();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void run();
    };
    // A restored bfcache page keeps the DOM it had: refresh before showing it again.
    const onPageShow = (evento: PageTransitionEvent) => {
      if (evento.persisted) void run();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", alVolverALaVentana);
    window.addEventListener("online", alVolverALaVentana);
    window.addEventListener("pageshow", onPageShow);

    // Same code path as every later tick, so a screen that starts empty can mount
    // without its own effect doing a synchronous state update.
    if (inmediatoRef.current) void run();

    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", alVolverALaVentana);
      window.removeEventListener("online", alVolverALaVentana);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [intervalMs]);
}
