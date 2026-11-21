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
