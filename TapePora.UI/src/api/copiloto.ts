// Archivo para hablar con el COPILOTO del COE en nuestro backend (CopilotoControlador).
// El copiloto SUGIERE cosas al operador; nunca decide solo.

import { obtener } from "./cliente";
// reuso el tipo Reporte: cada grupo trae reportes completos
import type { Reporte } from "./reportes";

// Un grupo de reportes que parecen del mismo problema. Coincide con GrupoDuplicadosDto.cs de C#
export interface GrupoDuplicados {
  reportes: Reporte[]; // los reportes del grupo (2 o más), del más viejo al más nuevo
  lat: number; // dónde está el grupo (el punto del primer reporte)
  lng: number;
  desde: string; // a qué hora llegó el primero (la fecha llega como texto)
  hasta: string; // a qué hora llegó el último
  mensaje: string; // texto listo, ej: "3 reportes parecen del mismo lugar"
}

// Pide los grupos de duplicados: GET /api/copiloto/duplicados (solo COE y admin)
export function obtenerDuplicados(): Promise<GrupoDuplicados[]> {
  return obtener<GrupoDuplicados[]>("/copiloto/duplicados");
}

export interface ZonaCortadaSugerida {
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  reporteIds: string[];
  mensaje: string;
}

export interface BorradorTarea {
  titulo: string;
  instrucciones: string;
  prioridad: string;
  mensaje: string;
}

export interface ResumenSituacion {
  total: number;
  criticos: number;
  ultimaHora: number;
  texto: string;
  desde: string;
  hasta: string;
}

export function obtenerSugerenciasZonaCortada(): Promise<ZonaCortadaSugerida[]> {
  return obtener<ZonaCortadaSugerida[]>("/copiloto/sugerir-zona-cortada");
}

export function obtenerBorradorTarea(reporteId: string): Promise<BorradorTarea> {
  return obtener<BorradorTarea>(`/copiloto/borrador-tarea/${reporteId}`);
}

export function obtenerResumenSituacion(minutos = 60, zona?: string): Promise<ResumenSituacion> {
  const params = new URLSearchParams({ minutos: String(minutos) });
  if (zona) params.set("zona", zona);
  return obtener<ResumenSituacion>(`/copiloto/resumen?${params.toString()}`);
}
