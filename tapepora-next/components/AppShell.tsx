"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { CopilotoOperativo } from "@/components/CopilotoOperativo";
import { PieDePagina } from "@/components/PieDePagina";
import { useAutenticacion } from "@/components/ContextoAutenticacion";

const enlaces = [
  { href: "/", etiqueta: "Inicio" },
  { href: "/reportes", etiqueta: "Reportes" },
  { href: "/nuevo-reporte", etiqueta: "Nuevo reporte" },
  { href: "/mi-perfil", etiqueta: "Mi perfil" },
];

/** Shell del COE / Administrador. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/" className="font-semibold tracking-tight">
            TapePora
          </Link>
          <ul className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            {enlaces.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2">
                  {e.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
          <div className="ml-auto">
            <CerrarSesion />
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <PieDePagina />
      <CopilotoOperativo />
    </div>
  );
}

function CerrarSesion() {
  const { usuario, cerrarSesion } = useAutenticacion();
  if (!usuario) return null;
  return (
    <button
      type="button"
      onClick={cerrarSesion}
      className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      Cerrar sesión
    </button>
  );
}
