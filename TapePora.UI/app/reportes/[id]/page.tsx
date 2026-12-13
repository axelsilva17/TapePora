import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { claseClasificacion } from "@/components/Pildora";

import { ReporteWorkspacePanel } from "@/components/ReporteWorkspacePanel";
import SeguimientoReporteEnVivo from "@/components/SeguimientoReporteEnVivo";
import { apiGet, ErrorApi } from "@/lib/api";
import { descripcionReporte, etiquetaSeguimiento, numeroReporte, ubicacionReporte } from "@/lib/seguimiento";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

const nivelParaClasificacion: Record<string, string> = {
  SinClasificar: "Sin clasificar",
  SePuedePasar: "Se puede pasar",
  Precaucion: "Precaución",
  NoSePuedePasar: "No se puede pasar",
};

function formatearFecha(iso?: string): string {
  if (!iso) return "Fecha no disponible";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function DetalleReportePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await apiGet<{ id: string; rol?: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  // Las operaciones (clasificar, tarea, zona cortada, confirmar) son del COE:
  // el vecino y la cuadrilla ven el reporte en modo lectura.
  const esCoe = session.rol === "OperadorCoe" || session.rol === "Administrador";
  const esVecino = session.rol === "Persona";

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
      <Link href={esVecino ? "/reportes/mis" : "/reportes"} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:underline">
        {esVecino ? "← Volver a mis reportes" : "← Volver a reportes"}
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Reporte {identificador}</h1>
        <p className="text-sm text-slate-600">
          {esCoe
            ? "Todo lo que se sabe del reporte a la izquierda; las operaciones del COE a la derecha."
            : "Detalle del reporte y seguimiento de la cuadrilla."}
        </p>
      </header>

      <div className={esCoe ? "grid grid-cols-1 gap-5 lg:grid-cols-3" : "grid grid-cols-1 gap-5"}>
        <div className={esCoe ? "space-y-4 lg:col-span-2" : "space-y-4"}>
          {/* ficha */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--color-menta)] bg-white p-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Clasificación actual</span>
              {nivel && nivel !== "Sin clasificar" ? (
                <span className={`pildora mt-1 ${claseClasificacion(nivel)}`}>{nivel}</span>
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
              <SeguimientoReporteEnVivo reporteId={reporte.id} seguimiento={etiquetaSeguimiento(reporte)} estadoInicial={reporte.tareaEstado ?? null} reporteReferencia={descripcionReporte(reporte)} />
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Recibido</span>
              <span className="mt-1 block">{formatearFecha(reporte.createdAt)}</span>
            </div>
          </div>

          {/* foto */}
          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Foto del reporte</span>
            {reporte.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={reporte.fotoUrl} alt="Foto del reporte" className="mx-auto mt-2 block max-h-80 w-auto max-w-full rounded-md object-contain" />
            ) : (
              <p className="mt-2 text-sm text-slate-500">Sin foto disponible</p>
            )}
          </div>

          {/* ubicación + comentario */}
          <div className="space-y-3 rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Ubicación</span>
              <p className="mt-1 break-words">{ubicacionReporte(reporte)}</p>
            </div>
            <div>
              <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">Comentario del vecino</span>
              <p className="mt-1 break-words">{reporte.descripcion || "Sin comentario"}</p>
            </div>
            <Link href={`/?reporte=${reporte.id}`} className="inline-block rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">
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

        {esCoe ? <ReporteWorkspacePanel reporte={reporte} mostrarFicha={false} /> : null}
      </div>
    </section>
  );
}
