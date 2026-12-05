// Cliente de las rutas /api/tareas. Las DTOs reflejan los tipos C# del backend;
// los Guid y las fechas llegan como cadenas (ISO en el caso de las fechas).

import { enviar, enviarConMetodo, obtener } from "./cliente";

export type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

export interface HistorialTareaDto {
  id: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  idUsuarios: string;
  cambiadoEn: string;
  observacion: string | null;
}

export interface TareaDto {
  id: string;
  reporteId: string;
  reporteNumero: number | null;
  reporteEstado: string;
  descripcion: string;
  instrucciones: string | null;
  cuadrillaId: string | null;
  cuadrillaNombre: string | null;
  estado: EstadoTareaApi;
  idUsuarios: string | null;
  asignadaEn: string | null;
  createdAt: string;
  // Vacío en los listados; completo en el detalle y en el historial.
  historial: HistorialTareaDto[];
}

export interface CrearTareaDto {
  reporteId: string;
  descripcion?: string | null;
  instrucciones?: string | null;
  cuadrillaId?: string | null;
}

export interface CambiarEstadoTareaDto {
  estado: EstadoTareaApi;
  observacion?: string | null;
}

export interface AsignarTareaDto {
  cuadrillaId: string;
}

export function obtenerTareas(): Promise<TareaDto[]> {
  return obtener<TareaDto[]>("/tareas");
}

export function obtenerTareaPorId(id: string): Promise<TareaDto> {
  return obtener<TareaDto>(`/tareas/${id}`);
}

export function crearTarea(datos: CrearTareaDto): Promise<TareaDto> {
  return enviar<TareaDto>("/tareas", datos);
}

export function asignarTarea(
  id: string,
  datos: AsignarTareaDto,
): Promise<TareaDto> {
  return enviar<TareaDto>(`/tareas/${id}/asignar`, datos);
}

export function cambiarEstadoTarea(
  id: string,
  datos: CambiarEstadoTareaDto,
): Promise<TareaDto> {
  return enviarConMetodo<TareaDto>(`/tareas/${id}/estado`, datos, "PATCH");
}

export function obtenerTareasMias(): Promise<TareaDto[]> {
  return obtener<TareaDto[]>("/tareas/mias");
}

export function obtenerHistorialTarea(id: string): Promise<HistorialTareaDto[]> {
  return obtener<HistorialTareaDto[]>(`/tareas/${id}/historial`);
}

// --- Orden de visita persistido (COE guarda, cuadrilla lee y marca visitada) ---
// Contratos C#: ParadaVisitaDto / OrdenVisitaDto / MarcarParadaVisitadaDto.
// No se inventa nombreCalle: si no hay dato real, queda null.
// No hay enum de turno en el backend (solo se exige no vacío): usamos un turno único.

export interface ParadaVisitaDto {
  reporteId: string;
  tareaId: string;
  orden: number;
  nombreCalle?: string | null;
  visitado: boolean;
}

export interface OrdenVisitaDto {
  cuadrillaId: string;
  turno: string;
  paradas: ParadaVisitaDto[];
}

/** Turno único compartido COE ↔ cuadrilla. El backend no define valores; no se inventa una lista. */
export const TURNO_ORDEN_VISITA = "General";

/** COE: guarda la sugerencia de orden por cuadrilla + turno. POST /tareas/orden-visita */
export function guardarOrdenVisita(orden: OrdenVisitaDto): Promise<OrdenVisitaDto> {
  return enviar<OrdenVisitaDto>("/tareas/orden-visita", orden);
}

/**
 * Cuadrilla: lee el orden guardado. GET /tareas/orden-visita/{cuadrillaId}?turno=
 * Devuelve null si el backend responde 404 (no hay orden); propaga el resto de errores.
 */
export async function obtenerOrdenVisita(
  cuadrillaId: string,
  turno: string,
): Promise<OrdenVisitaDto | null> {
  try {
    return await obtener<OrdenVisitaDto>(
      `/tareas/orden-visita/${cuadrillaId}?turno=${encodeURIComponent(turno)}`,
    );
  } catch (error) {
    if (error instanceof Error && error.message === "Error 404") return null;
    throw error;
  }
}

/**
 * Cuadrilla: marca una parada como visitada.
 * PATCH /tareas/orden-visita/{cuadrillaId}/turno/{turno}/paradas/{reporteId}/{tareaId}/visitada
 * El endpoint no recibe cuerpo; visitado=true lo fija el backend.
 */
export function marcarParadaVisitada(
  cuadrillaId: string,
  turno: string,
  reporteId: string,
  tareaId: string,
): Promise<ParadaVisitaDto> {
  return enviarConMetodo<ParadaVisitaDto>(
    `/tareas/orden-visita/${cuadrillaId}/turno/${encodeURIComponent(turno)}/paradas/${reporteId}/${tareaId}/visitada`,
    null,
    "PATCH",
  );
}
