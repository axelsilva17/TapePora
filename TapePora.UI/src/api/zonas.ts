import { enviar, enviarConMetodo, obtener } from "./cliente";

// `enviar` es POST; para POST custom reusamos `enviar` con ruta.

export interface ZonaCortada {
  id: string;
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  estado: string; // "Vigente" | "Levantado"
  idUsuarios: string;
  creadorNombreUsuario: string | null;
  idUsuariosLevantadoPor: string | null;
  levantadoPorNombreUsuario: string | null;
  levantadoEn: string | null;
  createdAt: string;
}

export interface ZonaCortadaPublica {
  id: string;
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  createdAt: string;
}

export interface CrearZonaCortada {
  descripcion: string;
  direccion?: string | null;
  lat: number;
  lng: number;
  reporteId?: string | null;
  tareaId?: string | null;
}

export interface VincularZonaCortada {
  reporteId?: string | null;
  tareaId?: string | null;
}

export function obtenerZonas(): Promise<ZonaCortada[]> {
  return obtener<ZonaCortada[]>("/zonas");
}

export function obtenerZonasVigentes(): Promise<ZonaCortadaPublica[]> {
  return obtener<ZonaCortadaPublica[]>("/zonas/vigentes");
}

export function crearZonaCortada(datos: CrearZonaCortada): Promise<ZonaCortada> {
  return enviar<ZonaCortada>("/zonas", datos);
}

export function levantarZonaCortada(id: string): Promise<ZonaCortada> {
  return enviarConMetodo<ZonaCortada>(`/zonas/${id}/levantar`, {}, "PATCH");
}

export function vincularZonaCortada(id: string, datos: VincularZonaCortada): Promise<ZonaCortada> {
  return enviar<ZonaCortada>(`/zonas/${id}/vincular`, datos);
}
