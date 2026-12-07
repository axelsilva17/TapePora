import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

function iniciales(texto: string): string {
  return texto.trim().slice(0, 1).toUpperCase() || "·";
}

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

      {reportes.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-center text-slate-500">
          No hay reportes cargados.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {reportes.map((reporte) => (
            <li key={reporte.id} className="flex items-start gap-3 px-4 py-3">
              <span aria-hidden="true" className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                {iniciales(reporte.descripcion)}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/reportes/${reporte.id}`} className="block font-medium hover:underline">
                  {reporte.descripcion || "Reporte sin descripción"}
                </Link>
                <p className="truncate text-sm text-slate-500">
                  {[reporte.estado, reporte.direccion].filter(Boolean).join(" · ") || "Sin detalles"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
