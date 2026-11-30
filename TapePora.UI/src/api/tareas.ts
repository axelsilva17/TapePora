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
