"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAutenticacion } from "@/components/ContextoAutenticacion";

/** Redirige a `/login` cuando no hay sesión. */
export function RutaProtegida({ children }: { children: ReactNode }) {
  const { usuario } = useAutenticacion();
  const router = useRouter();

  useEffect(() => {
    if (!usuario) router.replace("/login");
  }, [usuario, router]);

  if (!usuario) return null;
  return <>{children}</>;
}
