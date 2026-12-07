export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador";

export interface Usuario {
  id: string;
  nombreUsuario: string;
  rol: Rol;
  nombreCompleto?: string | null;
  activo?: boolean;
  cuadrillaId?: string | null;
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
