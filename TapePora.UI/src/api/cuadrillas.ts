// Cliente del endpoint /api/cuadrillas (solo cuadrillas activas, rol COE/Admin).

import { obtener } from "./cliente";

export interface CuadrillaDto {
  id: string;
  nombre: string;
  activa: boolean;
}

export function obtenerCuadrillas(): Promise<CuadrillaDto[]> {
  return obtener<CuadrillaDto[]>("/cuadrillas");
}
