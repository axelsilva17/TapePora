import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

const mapaNivel: Record<string, string> = {
  SinClasificar: "Sin clasificar",
  SePuedePasar: "Se puede pasar",
  Precaucion: "Precaución",
  NoSePuedePasar: "No se puede pasar",
};

function numeroReporte(numero: number | null | undefined): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function ubicacionReporte(reporte: Reporte): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;
  if (reporte.lat !== null && reporte.lng !== null) return `${reporte.lat}, ${reporte.lng}`;
  return "Sin ubicación escrita";
}

function etiquetaSeguimiento(reporte: Reporte): string {
  if (reporte.tareaEstado === "Resuelto") return "Resuelta";
  if (reporte.tareaEstado === "EnCamino") return "Cuadrilla en camino";
  if (reporte.tareaEstado === "Libre") return "Tarea asignada";
  if (reporte.estado === "Clasificado") return "Clasificada";
  return "Recibida";
}

function formatearFecha(iso?: string): string {
  if (!iso) return "Fecha no disponible";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function MisReportesPage() {
  let reportes: Reporte[] = [];
  let error: string | null = null;

  try {
    reportes = (await apiGet<Reporte[]>("/reportes/mios")) ?? [];
  } catch (err) {
    if (err instanceof ErrorApi && err.status === 401) redirect("/login");
    error = "No se pudieron cargar tus reportes.";
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mis reportes</h1>
        <p className="text-sm text-slate-600">Seguimiento de los reportes que enviaste.</p>
      </header>

      {error ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">No se pudieron cargar tus reportes</p>
          <p>{error}</p>
        </div>
      ) : reportes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="font-medium">Todavía no hiciste reportes</p>
          <p className="mt-1 text-sm text-slate-500">Cuando cargues un reporte, vas a ver acá su estado y seguimiento.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reportes.map((reporte) => {
            const nivelUi = mapaNivel[reporte.nivel ?? ""] ?? "Sin clasificar";
            return (
              <li key={reporte.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row">
                  {reporte.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="h-24 w-24 shrink-0 rounded-md object-cover" src={reporte.fotoUrl} alt="Foto del reporte" />
                  ) : (
                    <div className="h-24 w-24 shrink-0 rounded-md bg-slate-100" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-medium">{numeroReporte(reporte.numero)} · {ubicacionReporte(reporte)}</p>
                    <p className="text-xs text-slate-500">{formatearFecha(reporte.createdAt)}</p>
                    <p className="text-xs text-slate-500">Seguimiento: {etiquetaSeguimiento(reporte)}</p>
                    {nivelUi !== "Sin clasificar" ? (
                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{nivelUi}</span>
                    ) : (
                      <span className="text-xs text-slate-500">Sin clasificar</span>
                    )}
                  </div>
                  <div className="shrink-0">
                    <Link href={`/reportes/${reporte.id}`} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">
                      Ver
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Link href="/nuevo-reporte" className="inline-block rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800">
        Nuevo reporte
      </Link>
    </section>
  );
}
