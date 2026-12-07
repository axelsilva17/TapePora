"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { AppShellCuadrilla } from "@/components/AppShellCuadrilla";

/** Elige el shell según la sección (Cuadrilla vs COE/Persona). */
export function ShellSwitcher({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const Shell = pathname.startsWith("/cuadrilla") ? AppShellCuadrilla : AppShell;
  return <Shell>{children}</Shell>;
}
