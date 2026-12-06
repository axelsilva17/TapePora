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

// Parte de turno del COE: el texto para leer al cambiar de turno.
// Coincide con ParteTurnoDto.cs de C#
export interface ParteTurno {
  desde: string; // inicio de la ventana (la fecha llega como texto)
  hasta: string; // fin de la ventana
  total: number; // reportes recibidos en la ventana
  criticos: number;
  sinClasificar: number;
  zonasVigentes: number;
  tareasAbiertas: number;
  tareasSinAsignar: number;
  texto: string; // el parte listo para mostrar
  generadoPorIa: boolean; // false = lo armó una regla porque la IA no estaba disponible
}

// Dos reportes que podrían ser el mismo hecho aunque no caigan en la regla de 50 m / 2 h.
// Coincide con ParSimilarDto.cs de C#
export interface ParSimilar {
  reporteAId: string;
  reporteBId: string;
  distanciaMetros: number;
  motivo: string; // frase corta que explica por qué se parecen
}

// Pide el parte de turno: GET /api/copiloto/parte-turno?horas=8 (solo COE y admin)
export function obtenerParteTurno(horas = 8): Promise<ParteTurno> {
  const params = new URLSearchParams({ horas: String(horas) });
  return obtener<ParteTurno>(`/copiloto/parte-turno?${params.toString()}`);
}

// Prioridad del turno. Las reglas eligen qué entra y el orden; la IA solo redacta `motivo`.
// Coincide con PrioridadTurnoDto.cs de C#
export interface PrioridadTurno {
  clave: string;
  titulo: string;
  motivo: string; // listo para mostrar: IA si hay respuesta válida; si no, `motivoRegla`
  critica: boolean;
  ruta: string;
  peso: number;
  desde: number; // milisegundos Unix
  motivoRegla: string; // motivo original generado por reglas; siempre presente
  motivoIa: string | null; // motivo redactado por IA; null si se usa fallback por reglas
}

// Respuesta de GET /api/copiloto/prioridades-turno.
// El backend ahora envuelve la lista: `{ prioridades, memoriaUsada, memoriaCount }`.
// `prioridades` es la lista sin reordenar. `memoriaUsada` indica si se usó
// memoria; `memoriaCount` cuántos recuerdos. No se inventa texto extra.
export interface PrioridadesTurnoRespuesta {
  prioridades: PrioridadTurno[]; // lista sin reordenar
  memoriaUsada: boolean; // si el backend usó memoria
  memoriaCount: number; // cuántos recuerdos se usaron
}

// Pide las prioridades del turno (máximo 5): GET /api/copiloto/prioridades-turno (solo COE y admin).
// Mantiene compatibilidad: si llega un array crudo, se devuelve tal cual;
// la validación de `prioridades` y el fallback local `calcular` viven en el consumidor.
export function obtenerPrioridadesTurno(): Promise<PrioridadesTurnoRespuesta | PrioridadTurno[]> {
  return obtener<PrioridadesTurnoRespuesta | PrioridadTurno[]>("/copiloto/prioridades-turno");
}

// Pide los pares que se parecen: GET /api/copiloto/pares-similares?metros=300&horas=6
export function obtenerParesSimilares(
  metros = 300,
  horas = 6,
): Promise<ParSimilar[]> {
  const params = new URLSearchParams({
    metros: String(metros),
    horas: String(horas),
  });
  return obtener<ParSimilar[]>(`/copiloto/pares-similares?${params.toString()}`);
}
