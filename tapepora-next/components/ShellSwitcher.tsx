"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { AppShellCuadrilla } from "@/components/AppShellCuadrilla";
import { PaginaSimple } from "@/components/PaginaSimple";

const rutasPaginaSimple = ["/login", "/registro", "/recuperar", "/reset-password", "/mapa-invitado", "/en-construccion", "/no-encontrada"];

/** Elige el shell según la sección (Página simple / Cuadrilla / COE / Persona). */
export function ShellSwitcher({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (rutasPaginaSimple.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`))) {
    return <PaginaSimple className={pathname === "/login" ? "tp-login" : undefined}>{children}</PaginaSimple>;
  }

  const Shell = pathname.startsWith("/cuadrilla") ? AppShellCuadrilla : AppShell;
  return <Shell>{children}</Shell>;
}
