"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { EVENTO_SESION_EXPIRADA } from "@/lib/events";
import type { Usuario } from "@/lib/types";

const CLAVE_SESION = "tapepora.sesion";

interface ValorContexto {
  usuario: Usuario | null;
  iniciarSesion: (usuario: Usuario) => void;
  cerrarSesion: () => void;
}

const Contexto = createContext<ValorContexto | null>(null);

const detallePorRol: Record<Usuario["rol"], string> = {
  Persona: "Vecino · Cuenta registrada",
  OperadorCoe: "Operadora COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administración",
};

function leerSesion(): Usuario | null {
  try {
    const guardado = window.sessionStorage.getItem(CLAVE_SESION);
    if (!guardado) return null;
    return JSON.parse(guardado) as Usuario;
  } catch {
    return null;
  }
}

function guardarSesion(usuario: Usuario): void {
  try {
    window.sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
  } catch {
    // sin persistencia la sesión sigue activa en memoria
  }
}

function borrarSesion(): void {
  try {
    window.sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    // nada que borrar
  }
}

export function ContextoAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  // La cookie httpOnly es la fuente de verdad: al cargar se refresca vía /me.
  useEffect(() => {
    let activo = true;
    const inicial = leerSesion();
    if (inicial) setUsuario(inicial);

    fetch("/api/autenticacion/me", { credentials: "include" })
      .then((respuesta) => {
        if (!activo) return;
        if (!respuesta.ok) throw new Error(String(respuesta.status));
        return respuesta.json() as Promise<{ id: string; nombreUsuario: string; rol: Usuario["rol"] }>;
      })
      .then((datos) => {
        if (!activo || !datos) return;
        const actualizado: Usuario = {
          id: datos.id,
          nombreUsuario: datos.nombreUsuario,
          rol: datos.rol,
          detalle: detallePorRol[datos.rol] ?? "",
        };
        guardarSesion(actualizado);
        setUsuario(actualizado);
      })
      .catch(() => {
        if (!activo) return;
        borrarSesion();
        setUsuario(null);
      });

    return () => {
      activo = false;
    };
  }, [pathname]);

  // Un 401 en cualquier llamada invalida la sesión. Idempotente; no redirige desde acá:
  // `RutaProtegida` / server components reaccionan a `usuario === null`.
  useEffect(() => {
    function alExpirarSesion() {
      borrarSesion();
      setUsuario(null);
      router.replace("/login");
    }

    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
  }, [router]);

  const valor = useMemo<ValorContexto>(
    () => ({
      usuario,
      iniciarSesion: (nuevo) => {
        guardarSesion(nuevo);
        setUsuario(nuevo);
      },
      cerrarSesion: () => {
        void fetch("/api/autenticacion/salir", { method: "POST", credentials: "include" }).catch(() => undefined);
        borrarSesion();
        setUsuario(null);
        router.replace("/login");
      },
    }),
    [usuario, router],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAutenticacion(): ValorContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useAutenticacion debe usarse dentro de ContextoAutenticacion");
  return contexto;
}
