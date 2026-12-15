export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador";

export interface Usuario {
  id: string;
  nombreUsuario: string;
  rol: Rol;
  nombreCompleto?: string | null;
  activo?: boolean;
  cuadrillaId?: string | null;
  /** Descripción legible por rol (para mostrar en perfil, etc.). */
  detalle?: string;
}

export interface Reporte {
  id: string;
  numero?: number;
  descripcion: string;
  fotoUrl: string | null;
  estado: string;
  lat: number | null;
  lng: number | null;
  nivel?: string;
  direccion: string | null;
  createdAt?: string;
  tareaId?: string | null;
  tareaEstado?: string | null;
  zonaCortadaId?: string | null;
}

/** Zona cortada tal como la devuelve `/api/zonas/vigentes` (el mapa que ve el invitado). */
export interface ZonaCortadaPublica {
  id: string;
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  /** Calle de la cuadra cortada; null si el backend todavía no resolvió la geometría. */
  nombreCalle?: string | null;
  /** Puntos [lat, lng] de la cuadra, guardados con la zona. Vacío = no hay geometría guardada. */
  puntos?: [number, number][];
  createdAt?: string;
}
