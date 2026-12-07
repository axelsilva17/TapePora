"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { PieDePagina } from "@/components/PieDePagina";

const enlaces = [
  { href: "/cuadrilla/mis-tareas", etiqueta: "Mis tareas" },
  { href: "/cuadrilla/mi-perfil", etiqueta: "Mi perfil" },
];

/** Shell de Cuadrilla. */
export function AppShellCuadrilla({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/cuadrilla" className="font-semibold tracking-tight">
            TapePora · Cuadrilla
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
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <PieDePagina />
    </div>
  );
}
