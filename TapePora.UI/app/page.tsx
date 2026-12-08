import { Suspense } from "react";
import { redirect } from "next/navigation";

import { MapaDynamic } from "@/components/MapaDynamic";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function MapaPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mapa</h1>
        <p className="text-sm text-slate-600">Reportes y zonas cortadas con su clasificación.</p>
      </header>
      <Suspense fallback={<div className="h-[70vh] w-full animate-pulse rounded-lg bg-slate-100" />}>
        <MapaDynamic />
      </Suspense>
    </section>
  );
}
