import { useState, useSyncExternalStore } from "react";

/** A partir de este ancho la navegación se muestra fija al costado. */
const CONSULTA_ESCRITORIO = "(min-width: 900px)";

function suscribir(alCambiar: () => void): () => void {
  const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
  consulta.addEventListener("change", alCambiar);
  return () => consulta.removeEventListener("change", alCambiar);
}

function obtenerSnapshot(): boolean { return window.matchMedia(CONSULTA_ESCRITORIO).matches; }
function obtenerSnapshotServidor(): boolean { return true; }

/** Navegación inicia abierta en escritorio y cerrada en móvil; sincroniza breakpoint. */
export function useNavegacionVisible() {
  const breakpointCoincide = useSyncExternalStore(suscribir, obtenerSnapshot, obtenerSnapshotServidor);
  const [visible, setVisible] = useState(breakpointCoincide);
  const [breakpointAnterior, setBreakpointAnterior] = useState(breakpointCoincide);

  // React render-phase adjustment: reset user toggle when breakpoint changes.
  if (breakpointAnterior !== breakpointCoincide) { setBreakpointAnterior(breakpointCoincide); setVisible(breakpointCoincide); }

  return [visible, setVisible] as const;
}
