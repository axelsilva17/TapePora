import type { Reporte } from "./types";

/** On-screen notice for a task state the user has not seen yet. */
export interface StatusNotice {
  /** Stable per report + state, so the same flip is announced once. */
  key: string;
  message: string;
}

/** Ergonomic form of a reporte number: R-007. */
export function numeroReporte(numero?: number | null): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

/** Written address, falling back to coordinates and then to a placeholder. */
export function ubicacionReporte(reporte: Pick<Reporte, "direccion" | "lat" | "lng">): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;
  if (reporte.lat !== null && reporte.lat !== undefined && reporte.lng !== null && reporte.lng !== undefined) {
    return `${reporte.lat}, ${reporte.lng}`;
  }
  return "Sin ubicación escrita";
}

/** Short label naming a reporte inside a notice. */
export function descripcionReporte(reporte: Pick<Reporte, "numero" | "direccion" | "lat" | "lng">): string {
  return `${numeroReporte(reporte.numero)} · ${ubicacionReporte(reporte)}`;
}

const ETIQUETA_TAREA: Record<string, string> = { Resuelto: "Resuelta", EnCamino: "Cuadrilla en camino", Libre: "Tarea asignada" };

/** Seguimiento label shared by the report list, the detail page and its live island. */
export function etiquetaSeguimiento(reporte: Pick<Reporte, "tareaEstado" | "estado">): string {
  const deTarea = ETIQUETA_TAREA[reporte.tareaEstado ?? ""];
  if (deTarea) return deTarea;
  if (reporte.estado === "Clasificado") return "Clasificada";
  return "Recibida";
}

/** The two task states a user cares about; everything else is silent. */
export function noticeForTareaEstado(reportId: string, tareaEstado: string | null | undefined, reference: string): StatusNotice | null {
  if (tareaEstado === "EnCamino") return { key: `${reportId}:EnCamino`, message: `La cuadrilla está en camino: ${reference}` };
  if (tareaEstado === "Resuelto") return { key: `${reportId}:Resuelto`, message: `El reporte fue resuelto: ${reference}` };
  return null;
}
