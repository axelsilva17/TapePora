const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export async function obtener<T>(ruta: string): Promise<T> {
  const respuesta = await fetch(`${API_URL}${ruta}`, { credentials: "include" });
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
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
  return respuesta.json() as Promise<T>;
}
