const API_URL = import.meta.env.VITE_API_URL ?? "/api";

/** Evento global que avisa que la sesión dejó de ser válida (HTTP 401). */
export const EVENTO_SESION_EXPIRADA = "tapepora:sesion-expirada";

/**
 * Emite el aviso de sesión expirada antes de lanzar el error.
 * No redirige: `RutaProtegida` reacciona al usuario en null del contexto.
 */
function notificarSesionExpirada(respuesta: Response): void {
  if (respuesta.status !== 401) return;
  window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA));
}

export async function obtener<T>(ruta: string): Promise<T> {
  const respuesta = await fetch(`${API_URL}${ruta}`, { credentials: "include" });
  notificarSesionExpirada(respuesta);
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
  return respuesta.json() as Promise<T>;
}

export async function enviar<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    credentials: "include",
  });
  notificarSesionExpirada(respuesta);
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
  return respuesta.json() as Promise<T>;
}

// Helper mínimo para los endpoints JSON que no son POST (hoy, PATCH de estado).
// Mantiene la misma convención de sesión y de errores que obtener/enviar.
export async function enviarConMetodo<T>(
  ruta: string,
  cuerpo: unknown,
  metodo: "PATCH" | "PUT",
): Promise<T> {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    credentials: "include",
  });
  notificarSesionExpirada(respuesta);
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
  return respuesta.json() as Promise<T>;
}
/** Error con el mensaje que manda el backend ({ mensaje }) y el status HTTP. */
export class ErrorApi extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** PATCH/PUT/DELETE cuya respuesta no trae cuerpo (204). Conserva el mensaje del servidor. */
export async function enviarSinRespuesta(
  ruta: string,
  metodo: "PATCH" | "PUT" | "DELETE",
  cuerpo?: unknown,
): Promise<void> {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    credentials: "include",
  });
  notificarSesionExpirada(respuesta);
  if (!respuesta.ok) {
    let mensaje = `Error ${respuesta.status}`;
    try {
      const datos = await respuesta.json();
      if (datos?.mensaje) mensaje = datos.mensaje;
    } catch {
      /* sin cuerpo JSON */
    }
    throw new ErrorApi(mensaje, respuesta.status);
  }
}