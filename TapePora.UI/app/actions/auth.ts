"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:5000";
const NOMBRE_COOKIE = "tapepora.token";

type RolUsuario = "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador";
const rutaInicioPorRol: Record<RolUsuario, string> = {
  Persona: "/nuevo-reporte",
  OperadorCoe: "/",
  Cuadrilla: "/cuadrilla/mis-tareas",
  Administrador: "/",
};
const ROL_LOGIN_DEFECTO = "Persona";

export type AuthFormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[]>;
      // S9: el COE (OperadorCoe/Administrador) debe elegir turno antes de entrar.
      requiereTurno?: boolean;
    }
  | undefined;

interface CookieSeteada {
  value: string;
  expires?: Date;
}

function extraerCookie(header: string | null, nombre: string): CookieSeteada | null {
  if (!header) return null;

  // puede haber varias cookies; buscamos la nuestra
  const cookiesSeteadas = header.split(/,(?=[^;,]+=)/);
  for (const bloque of cookiesSeteadas) {
    const partes = bloque.trim().split(";");
    const primera = partes[0];
    const idx = primera.indexOf("=");
    if (idx === -1) continue;

    const nombreCookie = primera.slice(0, idx).trim();
    if (nombreCookie !== nombre) continue;

    const value = primera.slice(idx + 1).trim();
    let expires: Date | undefined;

    for (const atributo of partes.slice(1)) {
      const [clave, valor] = atributo.split("=");
      if (clave.trim().toLowerCase() === "expires" && valor) {
        const fecha = new Date(valor.trim());
        if (!Number.isNaN(fecha.getTime())) expires = fecha;
      }
    }

    return { value, expires };
  }

  return null;
}

async function relayarCookieDeSesion(setCookieHeader: string | null): Promise<void> {
  const recibida = extraerCookie(setCookieHeader, NOMBRE_COOKIE);
  if (!recibida) return;

  const jar = await cookies();
  const cabeceras = await headers();
  const host = cabeceras.get("host") ?? "";
  const esLocalhost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const esHttps =
    !esLocalhost &&
    (cabeceras.get("x-forwarded-proto")?.split(",")[0].trim() === "https" ||
      cabeceras.get("x-forwarded-protocol") === "https");
  jar.set(NOMBRE_COOKIE, recibida.value, {
    httpOnly: true,
    sameSite: "lax",
    // La cookie viaja al navegador sobre el esquema con el que el navegador pidió el front:
    // en Vercel (HTTPS) secure:true; en HTTP local, secure omitiría la cookie por completo.
    secure: esHttps,
    path: "/",
    expires: recibida.expires,
  });
}

export async function login(state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const nombreUsuario = String(formData.get("nombreUsuario") ?? "").trim();
  const clave = String(formData.get("clave") ?? "");
  const rol = String(formData.get("rol") ?? ROL_LOGIN_DEFECTO);

  const fieldErrors: Record<string, string[]> = {};
  if (!nombreUsuario) fieldErrors.nombreUsuario = ["El nombre de usuario es obligatorio."];
  if (!clave) fieldErrors.clave = ["La contraseña es obligatoria."];
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/autenticacion/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombreUsuario, clave, rol }),
      cache: "no-store",
    });
  } catch { return { error: "No se pudo conectar con la API." }; }

  if (respuesta.status === 401) return { error: "Credenciales inválidas." };
  if (respuesta.status === 400) return { error: "Revisá los datos ingresados." };
  if (!respuesta.ok) return { error: `No se pudo iniciar sesión (${respuesta.status}).` };

  await relayarCookieDeSesion(respuesta.headers.get("set-cookie"));

  const usuario = (await respuesta.json().catch(() => null)) as { rol?: string } | null;
  const rolKey = (usuario?.rol ?? "Persona") as RolUsuario;

  // S9: el operador/admin del COE elige su turno antes de entrar (paso con preselección).
  if (rolKey === "OperadorCoe" || rolKey === "Administrador") return { requiereTurno: true };

  redirect(rutaInicioPorRol[rolKey] ?? "/");
}

export async function registrar(state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const apellido = String(formData.get("apellido") ?? "").trim();
  const nombreUsuario = String(formData.get("nombreUsuario") ?? "").trim();
  const clave = String(formData.get("clave") ?? "");

  const fieldErrors: Record<string, string[]> = {};
  if (!nombre) fieldErrors.nombre = ["El nombre es obligatorio."];
  if (!apellido) fieldErrors.apellido = ["El apellido es obligatorio."];
  if (nombreUsuario.length < 3) fieldErrors.nombreUsuario = ["El nombre de usuario debe tener entre 3 y 100 caracteres."];
  if (clave.length < 6) fieldErrors.clave = ["La contraseña debe tener entre 6 y 100 caracteres."];
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/autenticacion/registrar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nombre, apellido, nombreUsuario, clave }),
      cache: "no-store",
    });
  } catch {
    return { error: "No se pudo conectar con la API." };
  }

  if (respuesta.status === 409) return { error: "Ese nombre de usuario ya está en uso." };
  if (respuesta.status === 400) return { error: "Revisá los datos ingresados." };
  if (!respuesta.ok) return { error: `No se pudo registrar (${respuesta.status}).` };

  await relayarCookieDeSesion(respuesta.headers.get("set-cookie"));

  redirect(rutaInicioPorRol.Persona);
}
