import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { claseEstado, claseClasificacion } from "@/components/Pildora";

import { AsignarCuadrilla } from "@/components/AsignarCuadrilla";
import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";

export const dynamic = "force-dynamic";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

interface TareaDto {
  id: string;
  reporteId: string;
  reporteNumero: number | null;
  reporteEstado: string;
  descripcion: string;
  instrucciones: string | null;
  cuadrillaId: string | null;
  cuadrillaNombre: string | null;
  estado: EstadoTareaApi;
  idUsuarios: string | null;
  asignadaEn: string | null;
  createdAt: string;
}

interface HistorialTareaDto {
  id: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  idUsuarios: string;
  cambiadoEn: string;
  observacion: string | null;
}

interface CuadrillaDto {
  id: string;
  nombre: string;
  activa: boolean;
}

const estadoLabel: Record<string, string> = {
  Libre: "Sin iniciar",
  EnCamino: "En camino",
  Resuelto: "Resuelto",
  SinAsignar: "Sin asignar",
};

function etiquetaEstado(estado: string | null): string {
  if (!estado) return estadoLabel.SinAsignar;
  return estadoLabel[estado] ?? estado;
}

function numeroReporte(numero: number | null | undefined): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return "Sin fecha";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function nivelParaClasificacion(nivel?: string | null): string | null {
  switch (nivel) {
    case "SePuedePasar":
      return "Se puede pasar";
    case "Precaucion":
      return "Precaución";
    case "NoSePuedePasar":
      return "No se puede pasar";
    default:
      return null;
  }
}

function ubicacionReporte(reporte: Reporte): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;
  if (reporte.lat !== null && reporte.lng !== null) return `${reporte.lat}, ${reporte.lng}`;
  return "Sin ubicación escrita";
}

export default async function DetalleTareaCoePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  let tarea: TareaDto;
  try {
    const datos = await apiGet<TareaDto>(`/tareas/${id}`);
    if (datos === null) redirect("/login");
    tarea = datos;
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) notFound();
    if (error instanceof ErrorApi && error.status === 401) redirect("/login");
    // sin acceso o no existe
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">No se pudo cargar la tarea</h1>
        <p className="text-sm text-slate-600">No hay una tarea con ese identificador o no tenés acceso.</p>
        <Link href="/tareas" className="rounded-md border border-[var(--color-menta)] px-4 py-2 text-sm hover:bg-slate-100">
          Volver a tareas
        </Link>
      </section>
    );
  }

  const historial = (await apiGet<HistorialTareaDto[]>(`/tareas/${id}/historial`).catch(() => [])) ?? [];
  const cuadrillas = (await apiGet<CuadrillaDto[]>("/cuadrillas").catch(() => [])) ?? [];

  let reporte: Reporte | null = null;
  let errorReporte = false;
  if (tarea.reporteId) {
    try {
      reporte = await apiGet<Reporte>(`/reportes/${tarea.reporteId}`);
    } catch {
      errorReporte = true;
    }
  }

  const nivel = reporte ? nivelParaClasificacion(reporte.nivel) : null;

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Detalle de tarea {numeroReporte(tarea.reporteNumero)}</h1>
        <p className="text-sm text-slate-600">Detalle guardado en el servidor, con historial real y reasignación de cuadrilla.</p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* ficha */}
          <div className="space-y-2 rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <p className="text-sm font-semibold text-slate-500">{numeroReporte(tarea.reporteNumero)}</p>
            <span className={`pildora ${claseEstado(etiquetaEstado(tarea.estado))}`}>{etiquetaEstado(tarea.estado)}</span>
            <h2 className="text-lg font-semibold">{tarea.descripcion || "Sin descripción"}</h2>
            <p className="text-xs text-slate-500">Creada: {formatearFecha(tarea.createdAt)}</p>
            <p className="text-xs text-slate-500">Asignada: {formatearFecha(tarea.asignadaEn)}</p>
            <p className="text-xs text-slate-500">Cuadrilla: {tarea.cuadrillaNombre ?? "Sin cuadrilla"}</p>
            <p className="text-xs text-slate-500">Estado del reporte: {tarea.reporteEstado || "No disponible"}</p>
          </div>

          {/* reporte origen */}
          <div className="space-y-3 rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <h2 className="text-sm font-semibold">Reporte de origen</h2>
            {errorReporte ? (
              <p className="text-sm text-slate-500">No se pudo cargar el reporte de origen.</p>
            ) : reporte ? (
              <>
                <p className="text-sm">{ubicacionReporte(reporte)}</p>
                {nivel ? <span className={`pildora ${claseClasificacion(nivel)}`}>{nivel}</span> : <p className="text-sm text-slate-500">Sin clasificar</p>}
                {reporte.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={reporte.fotoUrl} alt="Foto del reporte de origen" className="mx-auto block max-h-60 w-auto max-w-full rounded-md object-contain" />
                ) : (
                  <p className="text-sm text-slate-500">Sin foto disponible</p>
                )}
                <Link href={`/reportes/${reporte.id}`} className="inline-block rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">
                  Ver reporte completo
                </Link>
              </>
            ) : (
              <p className="text-sm text-slate-500">Cargando reporte.</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {/* asignación */}
          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <h2 className="text-sm font-semibold">Asignación</h2>
            <p className="mt-1 text-sm text-slate-600">Asigná o reasigná la tarea a una cuadrilla activa. No cambia el estado.</p>
            <div className="mt-3">
              <AsignarCuadrilla tareaId={tarea.id} cuadrillaIdActual={tarea.cuadrillaId} cuadrillas={cuadrillas} />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <h2 className="text-sm font-semibold">Instrucciones</h2>
            <p className="mt-1 text-sm">{tarea.instrucciones ?? "Esta tarea no tiene instrucciones cargadas."}</p>
          </div>

          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <h2 className="text-sm font-semibold">Historial de estados</h2>
            {historial.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">Todavía no hay cambios de estado registrados.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {historial.map((cambio) => (
                  <li key={cambio.id} className="border-l-2 border-[var(--color-menta)] pl-3 text-sm">
                    <span className="block text-xs text-slate-500">{formatearFecha(cambio.cambiadoEn)}</span>
                    <span>
                      {cambio.estadoAnterior ? `${etiquetaEstado(cambio.estadoAnterior)} → ${etiquetaEstado(cambio.estadoNuevo)}` : etiquetaEstado(cambio.estadoNuevo)}
                    </span>
                    {cambio.observacion && <span className="block text-xs text-slate-500">{cambio.observacion}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link href="/tareas" className="inline-block rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">
            Volver a tareas
          </Link>
        </div>
      </div>

      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <p className="font-medium">Información orientativa, no de emergencia</p>
        <p className="mt-1">La información es reportada por vecinos y clasificada por una inteligencia artificial. TapePoraApp no reemplaza a Defensa Civil.</p>
      </div>
    </section>
  );
}
