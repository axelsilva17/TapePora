import { Suspense } from "react";
import Link from "next/link";

import { MapaDynamic } from "@/components/MapaDynamic";

/** Mapa público (invitado): mismas capas, sin la ficha del reporte ni sesión. */
export default function MapaInvitadoPage() {
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Mapa</h1>
        <Link href="/login" className="rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">← Volver al login</Link>
      </header>
      <Suspense fallback={<div className="h-[70vh] w-full animate-pulse rounded-lg bg-slate-100" />}>
        <MapaDynamic publico />
      </Suspense>
    </section>
  );
}
