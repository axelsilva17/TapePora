// Avisos flotantes ("toasts"): cartelitos abajo a la derecha que se van solos.
// Los mando por un evento del navegador así cualquier componente los puede usar
// sin tener que pasar props ni envolver la app en un contexto.

export type TipoAviso = "exito" | "error" | "info";

export type AvisoFlotante = { id: number; texto: string; tipo: TipoAviso };

export const EVENTO_AVISO = "tp:aviso";
// Tiky escucha estos dos para festejar o ponerse nervioso
export const EVENTO_TIKY_FESTEJO = "tiky:festejo";
export const EVENTO_TIKY_ERROR = "tiky:error";

let ultimoId = 0;

export function mostrarAviso(texto: string, tipo: TipoAviso = "exito") {
  if (typeof window === "undefined") return;
  ultimoId += 1;
  window.dispatchEvent(new CustomEvent<AvisoFlotante>(EVENTO_AVISO, { detail: { id: ultimoId, texto, tipo } }));
  if (tipo === "exito") window.dispatchEvent(new Event(EVENTO_TIKY_FESTEJO));
  if (tipo === "error") window.dispatchEvent(new Event(EVENTO_TIKY_ERROR));
}
