import { redirect } from "next/navigation";

import { AvisoDuplicados } from "@/components/AvisoDuplicados";
import ReportesLista from "@/components/ReportesLista";
import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ReportesPage() {
  // verificamos sesión server-side antes de pedir datos
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  let reportes: Reporte[] = [];
  try {
    reportes = (await apiGet<Reporte[]>("/reportes")) ?? [];
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 401) redirect("/login");
    if (error instanceof ErrorApi && error.status === 403) {
      return (
        <p role="alert" className="rounded-md bg-amber-50 px-4 py-3 text-amber-800">
          Tu rol no tiene acceso a la lista de reportes.
        </p>
      );
    }
    throw error;
  }

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Reportes</h1>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-sm text-slate-600">{reportes.length}</span>
      </header>
      <AvisoDuplicados />
      <ReportesLista reportes={reportes} />
    </section>
  );
}
