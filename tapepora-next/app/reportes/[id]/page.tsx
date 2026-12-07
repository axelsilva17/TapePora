import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

const nivelParaClasificacion: Record<string, string> = {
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

function seguimientoDe(reporte: Reporte): string {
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

  const identificador = numeroReporte(reporte.numero);
  const nivel = nivelParaClasificacion[reporte.nivel ?? "SinClasificar"] ?? null;

  return (
    <section className="space-y-5">
      <Link href="/reportes" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:underline">
        ← Volver a reportes
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Reporte {identificador}</h1>
        <p className="text-sm text-slate-600">Todo lo que se sabe del reporte a la izquierda; las operaciones del COE a la derecha.</p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* ficha */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Clasificación actual</span>
              {nivel && nivel !== "Sin clasificar" ? (
                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-sm font-medium text-slate-700">{nivel}</span>
              ) : (
                <span className="mt-1 block">Sin clasificar</span>
              )}
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Estado</span>
              <span className="mt-1 block">{reporte.estado || "—"}</span>
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Seguimiento</span>
              <span className="mt-1 block">{seguimientoDe(reporte)}</span>
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Recibido</span>
              <span className="mt-1 block">{formatearFecha(reporte.createdAt)}</span>
            </div>
          </div>

          {/* foto */}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Foto del reporte</span>
            {reporte.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={reporte.fotoUrl} alt="Foto del reporte" className="mt-2 max-h-80 w-full rounded-md object-cover" />
            ) : (
              <p className="mt-2 text-sm text-slate-500">Sin foto disponible</p>
            )}
          </div>

          {/* ubicación + comentario */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Ubicación</span>
              <p className="mt-1 break-words">{ubicacionReporte(reporte)}</p>
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Comentario del vecino</span>
              <p className="mt-1 break-words">{reporte.descripcion || "Sin comentario"}</p>
            </div>
            <Link href={`/?reporte=${reporte.id}`} className="inline-block rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">
              Ver en mapa
            </Link>
          </div>

          <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <p className="font-medium">Información orientativa, no de emergencia</p>
            <p className="mt-1">
              La información es reportada por vecinos y clasificada con ayuda de una inteligencia artificial que
              puede equivocarse. TapePoraApp no reemplaza a Defensa Civil ni a los servicios de emergencia.
            </p>
          </div>
        </div>

        {/* lateral: operaciones COE (ReporteWorkspacePanel) pendiente en una próxima iteración */}
        <aside className="space-y-3 rounded-lg border border-dashed border-slate-300 bg-white p-4">
          <p className="text-sm font-medium">Operaciones del COE</p>
          <p className="text-xs text-slate-500">
            Reclasificación, crear tarea, crear zona y borrador IA se migran en el módulo de tareas. Mientras
            tanto, la versión completa sigue disponible en <code className="rounded bg-slate-200 px-1">TapePora.UI</code>.
          </p>
          <Link href="/reportes" className="inline-block rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">
            ← Volver
          </Link>
        </aside>
      </div>
    </section>
  );
}
