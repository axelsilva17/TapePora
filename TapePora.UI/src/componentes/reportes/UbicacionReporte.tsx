// Ubicación legible de un reporte.
// Barrio o calle cuando hay dirección; si no, "Sin dirección" + coordenadas en gris chico.
// Las coordenadas completas van en el tooltip cuando hay dirección. No se inventa dato.

import type { Reporte } from "../../api/reportes";
import estilos from "./UbicacionReporte.module.css";

/** Coordenadas reales redondeadas, o null si no hay punto. */
export function coordenadasReporte(reporte: Reporte): string | null {
  if (reporte.lat == null || reporte.lng == null) return null;
  return `${reporte.lat.toFixed(5)}, ${reporte.lng.toFixed(5)}`;
}

export function direccionReporte(reporte: Reporte): string {
  return reporte.direccion?.trim() || "Sin dirección";
}

export function UbicacionReporte({ reporte }: { reporte: Reporte }) {
  const direccion = reporte.direccion?.trim();
  const coordenadas = coordenadasReporte(reporte);

  if (direccion) {
    return (
      <span
        className={estilos.direccion}
        title={coordenadas ? `${direccion} · ${coordenadas}` : direccion}
      >
        {direccion}
      </span>
    );
  }

  return (
    <span className={estilos.direccion} title={coordenadas ?? undefined}>
      <span className={estilos.sinDireccion}>Sin dirección</span>
      {coordenadas ? (
        <span className={estilos.coordenadas}>{coordenadas}</span>
      ) : null}
    </span>
  );
}
