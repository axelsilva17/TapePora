"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

/** Leaflet: invalida tamaño / re-centra cuando el panel abre/cierra. */
export function AjustarMapa({ activo }: { activo: boolean }) {
  const mapa = useMap();
  useEffect(() => { if (!activo) return; const id = window.setTimeout(() => mapa.invalidateSize(), 250); return () => window.clearTimeout(id); }, [activo, mapa]);
  return null;
}
