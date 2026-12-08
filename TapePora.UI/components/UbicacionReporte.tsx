import type { Reporte } from "@/lib/types";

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
      <span className="block max-w-[280px] text-sm text-slate-500 [overflow-wrap:anywhere]" title={coordenadas ? `${direccion} · ${coordenadas}` : direccion}>
        {direccion}
      </span>
    );
  }

  return (
    <span className="block max-w-[280px] text-sm text-slate-500" title={coordenadas ?? undefined}>
      <span className="block">Sin dirección</span>
      {coordenadas ? <span className="mt-[2px] block text-[11px] tabular-nums text-slate-500">{coordenadas}</span> : null}
    </span>
  );
}
