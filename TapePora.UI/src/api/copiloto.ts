// Archivo para hablar con el COPILOTO del COE en nuestro backend (CopilotoControlador).
// El copiloto SUGIERE cosas al operador; nunca decide solo.

import { obtener } from "./cliente";
// reuso el tipo Reporte: cada grupo trae reportes completos
import type { Reporte } from "./reportes";

// Un grupo de reportes que parecen del mismo problema. Coincide con GrupoDuplicadosDto.cs de C#
export interface GrupoDuplicados {
  reportes: Reporte[]; // los reportes del grupo (2 o más), del más viejo al más nuevo
  lat: number; // dónde está el grupo (el punto del primer reporte)
  lng: number;
  desde: string; // a qué hora llegó el primero (la fecha llega como texto)
  hasta: string; // a qué hora llegó el último
  mensaje: string; // texto listo, ej: "3 reportes parecen del mismo lugar"
}

// Pide los grupos de duplicados: GET /api/copiloto/duplicados (solo COE y admin)
export function obtenerDuplicados(): Promise<GrupoDuplicados[]> {
  return obtener<GrupoDuplicados[]>("/copiloto/duplicados");
}
