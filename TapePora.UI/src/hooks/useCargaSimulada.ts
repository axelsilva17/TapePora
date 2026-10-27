import { useEffect, useState } from "react";

/** Retardo de demostración: no hay API conectada todavía. */
const RETARDO_MS = 350;

export function useCargaSimulada(ms = RETARDO_MS) {
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setCargando(false), ms);
    return () => clearTimeout(id);
  }, [ms]);

  return cargando;
}
