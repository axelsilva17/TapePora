import { obtener } from "./cliente";

/** Devuelve la cantidad de vecinos registrados en el sistema. */
export function obtenerCantidadVecinos(): Promise<number> {
  return obtener<number>("/estadisticas/vecinos-registrados");
}
