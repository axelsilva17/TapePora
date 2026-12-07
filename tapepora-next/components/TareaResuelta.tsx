"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import MapaPunto from "@/components/MapaPunto";
import type { Reporte } from "@/lib/types";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";
interface HistorialTareaDto { id: string; estadoAnterior: string | null; estadoNuevo: string; idUsuarios: string; cambiadoEn: string; observacion: string | null }
interface TareaDto { id: string; reporteId: string; reporteNumero: number | null; reporteEstado: string; descripcion: string; instrucciones: string | null; cuadrillaId: string | null; cuadrillaNombre: string | null; estado: EstadoTareaApi; idUsuarios: string | null; asignadaEn: string | null; createdAt: string; historial?: HistorialTareaDto[] }

function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function formatearFecha(iso: string | null | undefined): string { if (!iso) return "Fecha no disponible"; const f = new Date(iso); if (Number.isNaN(f.getTime())) return "Fecha no disponible"; return f.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
function ubicacionReporte(reporte: Reporte): string { const d = reporte.direccion?.trim(); if (d) return d; if (reporte.lat != null && reporte.lng != null) return `${reporte.lat}, ${reporte.lng}`; return "Ubicación no disponible"; }

export default function TareaResuelta({ id }: { id: string }) {
  const [tarea, setTarea] = useState<TareaDto | null>(null);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!id) { setCargando(false); return; }
    let activo = true; setCargando(true); setError(null); setErrorReporte(null); setReporte(null);
    fetch(`/api/tareas/${id}`, { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<TareaDto>) : Promise.reject(new Error())))
      .then(async (datos) => {
        if (!activo) return; setTarea(datos);
        try { const rr = await fetch(`/api/reportes/${datos.reporteId}`, { credentials: "include" }); if (!rr.ok) throw new Error(); const datosReporte = (await rr.json()) as Reporte; if (activo) setReporte(datosReporte); }
        catch { if (activo) setErrorReporte("No se pudo cargar la información del reporte de origen."); }
      })
      .catch(() => { if (activo) { setTarea(null); setError("No se pudo cargar la tarea. Puede que el identificador no exista."); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [id, intento]);

  if (cargando) return <p className="py-8 text-center text-sm text-slate-500" aria-busy="true">Cargando…</p>;

  if (error || !tarea) {
    return (<section className="space-y-4"><h1 className="text-2xl font-semibold">Tarea resuelta</h1><div className="rounded-lg border border-slate-200 bg-white p-4 text-sm"><p className="font-medium">No se pudo cargar la tarea resuelta</p><p className="mt-1 text-slate-600">{error ?? "No hay una tarea con ese identificador."}</p><button type="button" onClick={() => setIntento((v) => v + 1)} className="mt-3 rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100">Reintentar</button></div></section>);
  }

  if (tarea.estado !== "Resuelto") {
    return (<section className="space-y-4"><h1 className="text-2xl font-semibold">Tarea resuelta</h1><div className="rounded-lg border border-slate-200 bg-white p-4 text-center text-sm"><p className="font-medium">Esta tarea todavía no está resuelta</p><p className="mt-1 text-slate-600">El resumen de cierre se muestra cuando la cuadrilla marca la tarea como resuelta.</p><Link href={`/cuadrilla/tareas/${id ?? tarea.id}`} className="mt-3 inline-block rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-800">Ver detalle de la tarea</Link></div></section>);
  }

  const historial = tarea.historial ?? [];
  const cierre = [...historial].reverse().find((c) => c.estadoNuevo === "Resuelto");
  const fechaResolucion = cierre ? formatearFecha(cierre.cambiadoEn) : "Sin fecha registrada";

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Tarea resuelta</h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">Resuelto</span>
          <h2 className="text-lg font-semibold">Tarea completada</h2>
          <p className="text-sm text-slate-600">La cuadrilla registró la resolución de la tarea.</p>
          <hr className="border-slate-100" />
          <p className="text-xs font-semibold text-slate-500">{numeroReporte(tarea.reporteNumero)}</p>
          <h3 className="font-semibold">{tarea.descripcion}</h3>
          <p className="text-sm text-slate-600">{reporte ? ubicacionReporte(reporte) : "Ubicación no disponible"}</p>
          {tarea.cuadrillaNombre && <p className="text-xs text-slate-500">Cuadrilla: {tarea.cuadrillaNombre}</p>}
          {tarea.instrucciones && <p className="text-xs text-slate-500">Instrucciones: {tarea.instrucciones}</p>}
          <p className="text-xs text-slate-500">Creada: {formatearFecha(tarea.createdAt)}</p>
          <p className="text-xs text-slate-500">Resuelta: {fechaResolucion}</p>
          <Link href="/cuadrilla/mis-tareas" className="inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Volver a mis tareas</Link>
        </div>
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Reporte de origen</h2>
          {errorReporte ? <p className="text-sm text-red-700">{errorReporte}</p> : reporte ? (
            <div className="space-y-2">
              {reporte.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={reporte.fotoUrl} alt="Foto del reporte de origen" className="max-h-48 w-full rounded-md object-cover" />
              ) : <p className="text-sm text-slate-500">Sin foto disponible</p>}
              <div className="h-48 overflow-hidden rounded-md"><MapaPunto punto={reporte.lat != null && reporte.lng != null ? [reporte.lat, reporte.lng] : null} alElegir={() => {}} /></div>
            </div>
          ) : <p className="text-sm text-slate-500">Cargando datos del reporte.</p>}
          <Link href={`/cuadrilla/tareas/${id ?? tarea.id}`} className="inline-block rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100">Ver detalle de la tarea</Link>
        </div>
      </div>
    </section>
  );
}
