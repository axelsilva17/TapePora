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
