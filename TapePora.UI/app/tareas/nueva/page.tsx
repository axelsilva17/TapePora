import { redirect } from "next/navigation";

import CrearTarea, { type DatosTareaDesdeReporte } from "@/components/CrearTarea";
import { apiGet } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

function numeroReporte(numero: number | null | undefined): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function ubicacionReporte(reporte: Reporte): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;
  if (reporte.lat !== null && reporte.lng !== null) return `${reporte.lat}, ${reporte.lng}`;
  return "Sin ubicación escrita";
}

export default async function NuevaTareaPage({ searchParams }: { searchParams: Promise<{ reporteId?: string }> }) {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  const { reporteId } = await searchParams;

  let datosReporte: DatosTareaDesdeReporte | null = null;
  if (reporteId) {
    try {
      const reporte = await apiGet<Reporte>(`/reportes/${reporteId}`);
      if (reporte) {
        datosReporte = {
          reporteId: reporte.id,
          fotoUrl: reporte.fotoUrl,
          direccion: ubicacionReporte(reporte),
          descripcion: reporte.descripcion,
          identificador: numeroReporte(reporte.numero),
          lat: reporte.lat,
          lng: reporte.lng,
          nivel: reporte.nivel ?? null,
          tareaId: reporte.tareaId,
          tareaEstado: reporte.tareaEstado,
        };
      }
    } catch {
      datosReporte = null;
    }
  }

  return <CrearTarea datosReporte={datosReporte} />;
}
