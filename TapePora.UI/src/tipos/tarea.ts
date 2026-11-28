// Vista local de TareaDto: conserva los tres campos que ya usaba la UI y
// incorpora el resto de la respuesta real del backend.
export type EstadoTareaBackend = "Libre" | "EnCamino" | "Resuelto";

export interface HistorialTarea {
  id: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  idUsuarios: string;
  cambiadoEn: string;
  observacion: string | null;
}

export interface Tarea {
  id: string;
  reporteId: string;
  descripcion: string;
  instrucciones: string | null;
  cuadrillaId: string | null;
  cuadrillaNombre: string | null;
  estado: EstadoTareaBackend;
  idUsuarios: string | null;
  asignadaEn: string | null;
  createdAt: string;
  historial: HistorialTarea[];
}
