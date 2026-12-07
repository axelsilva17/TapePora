import { cookies } from "next/headers";

const NOMBRE_COOKIE = "tapepora.token";

const API_URL = process.env.API_URL ?? "http://localhost:5000";

export class ErrorApi extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ErrorApi";
  }
}

/** Cliente HTTP para Server Components / Server Actions: reenvía la cookie httpOnly. */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const jar = await cookies();
  const token = jar.get(NOMBRE_COOKIE)?.value;

  const headers = new Headers(init?.headers);
  if (token) headers.set("cookie", `${NOMBRE_COOKIE}=${token}`);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");

  return fetch(`${API_URL}/api${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

/** Devuelve `null` en 401; lanza `ErrorApi` en otros errores; `T` en éxito. */
export async function apiGet<T>(path: string): Promise<T | null> {
  const respuesta = await apiFetch(path, { method: "GET" });
  if (respuesta.status === 401) return null;
  if (!respuesta.ok) throw new ErrorApi(respuesta.status, `Error ${respuesta.status}`);
  return respuesta.json() as Promise<T>;
}
