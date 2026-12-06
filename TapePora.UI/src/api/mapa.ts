import { obtener } from "./cliente";

// Punto del mapa público: solo dónde está la calle y cómo está.
// No trae id, foto, comentario, dirección ni autor: el invitado no ve el reporte.
export interface PuntoMapaPublico {
  lat: number;
  lng: number;
  nivel: string; // "SePuedePasar" | "Precaucion" | "NoSePuedePasar"
}

// GET /api/mapa/publico — no requiere sesión.
export function obtenerPuntosMapaPublico(): Promise<PuntoMapaPublico[]> {
  return obtener<PuntoMapaPublico[]>("/mapa/publico");
}

// La cuadra de una calle (para dibujar una zona cortada sobre la calle en vez de un círculo).
// Coincide con CuadraDto.cs de C#
export interface Cuadra {
  calle: string | null; // el nombre de la calle (ej: "Córdoba"), si OpenStreetMap lo tiene
  puntos: [number, number][]; // los puntos de esquina a esquina: [latitud, longitud]
}

// GET /api/mapa/cuadra?lat=...&lng=... — no requiere sesión (la ve el invitado).
// Si no encontró calle cerca, el backend responde 404 y esta función tira error
export function obtenerCuadra(lat: number, lng: number): Promise<Cuadra> {
  return obtener<Cuadra>(`/mapa/cuadra?lat=${lat}&lng=${lng}`);
}
