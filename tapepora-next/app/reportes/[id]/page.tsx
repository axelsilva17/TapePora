import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DetalleReportePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  let reporte: Reporte | null = null;
  try {
    reporte = await apiGet<Reporte>(`/reportes/${id}`);
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) notFound();
    if (error instanceof ErrorApi && error.status === 401) redirect("/login");
    throw error;
  }

  if (reporte === null) redirect("/login");

  return (
    <article className="space-y-5">
      <Link href="/reportes" className="text-sm text-slate-500 hover:underline">
        ← Volver a reportes
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{reporte.descripcion || "Reporte"}</h1>
        <p className="text-sm text-slate-500">
          {[reporte.estado, reporte.direccion].filter(Boolean).join(" · ")}
        </p>
      </header>

      <dl className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Estado</dt>
          <dd className="mt-1">{reporte.estado || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Nivel</dt>
          <dd className="mt-1">{reporte.nivel ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Dirección</dt>
          <dd className="mt-1">{reporte.direccion ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Ubicación</dt>
          <dd className="mt-1">
            {reporte.lat != null && reporte.lng != null ? `${reporte.lat}, ${reporte.lng}` : "—"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Foto</dt>
          <dd className="mt-1 break-all">{reporte.fotoUrl ?? "—"}</dd>
        </div>
      </dl>
    </article>
  );
}
