/**
 * Un punto de la cuadra cortada, en el formato que usa Leaflet: [latitud, longitud].
 */
export type PuntoCuadra = [number, number];

/**
 * Los puntos de la cuadra que vienen guardados con la zona (los resuelve el backend
 * una sola vez y los persiste). Devuelve null cuando la zona no trae geometría usable:
 * ahí el mapa todavía puede preguntarle a `/api/mapa/cuadra` (filas viejas).
 *
 * Una cuadra es una línea: necesita al menos dos puntos, todos con dos coordenadas
 * numéricas. Si un punto está mal, no se dibuja media calle: se descarta la geometría
 * entera y el mapa usa el respaldo.
 */
export function puntosDeCuadra(valor: unknown): PuntoCuadra[] | null {
  if (!Array.isArray(valor) || valor.length < 2) return null;

  const puntos: PuntoCuadra[] = [];
  for (const punto of valor) {
    if (!Array.isArray(punto) || punto.length !== 2) return null;

    const [lat, lng] = punto;
    if (typeof lat !== "number" || typeof lng !== "number") return null;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    puntos.push([lat, lng]);
  }

  return puntos;
}
