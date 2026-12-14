"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { claseEstado, claseClasificacion } from "@/components/Pildora";
import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";

import MapaPunto from "@/components/MapaPunto";
import type { Reporte } from "@/lib/types";
import { mostrarAviso } from "@/lib/avisoFlotante";
import { EsqueletoLista } from "@/components/Esqueleto";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

interface HistorialTareaDto { id: string; estadoAnterior: string | null; estadoNuevo: string; idUsuarios: string; cambiadoEn: string; observacion: string | null }

interface TareaDto {
  id: string; reporteId: string; reporteNumero: number | null; reporteEstado: string; descripcion: string;
  instrucciones: string | null; cuadrillaId: string | null; cuadrillaNombre: string | null; estado: EstadoTareaApi;
  idUsuarios: string | null; asignadaEn: string | null; createdAt: string; historial?: HistorialTareaDto[];
}

const estadoLabel: Record<string, string> = { Libre: "Sin iniciar", EnCamino: "En camino", Resuelto: "Resuelto", SinAsignar: "Sin asignar" };
// The task state only moves forward, so a late refresh must never step it back.
const rangoEstado: Record<string, number> = { Libre: 0, EnCamino: 1, Resuelto: 2 };
function retrocede(actual: string | null | undefined, entrante: string | null | undefined): boolean {
  return (rangoEstado[String(entrante ?? "")] ?? 0) < (rangoEstado[String(actual ?? "")] ?? 0);
}
function etiquetaEstado(estado: string | null): string { return estado ? (estadoLabel[estado] ?? estado) : "Sin asignar"; }
function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function formatearFecha(iso: string | null | undefined): string { if (!iso) return "Sin fecha"; const f = new Date(iso); if (Number.isNaN(f.getTime())) return "Fecha no disponible"; return f.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
function nivelParaClasificacion(nivel?: string | null): string | null { switch (nivel) { case "SePuedePasar": return "Se puede pasar"; case "Precaucion": return "Precaución"; case "NoSePuedePasar": return "No se puede pasar"; default: return null; } }
function ubicacionReporte(reporte: Reporte): string { const d = reporte.direccion?.trim(); if (d) return d; if (reporte.lat != null && reporte.lng != null) return `${reporte.lat}, ${reporte.lng}`; return "Ubicación no disponible"; }

export default function DetalleTarea({ id }: { id: string }) {
  const [tarea, setTarea] = useState<TareaDto | null>(null);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
  const [accion, setAccion] = useState<"EnCamino" | "Resuelto" | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null);
  const [intento, setIntento] = useState(0);
  const [actualizadoEn, setActualizadoEn] = useState<Date | null>(null);
  // Set only while this screen is sending a change, so a refresh never overwrites it.
  const enAccionRef = useRef(false);

  useEffect(() => {
    if (!id) { setCargando(false); return; }
    let activo = true; setCargando(true); setError(null); setErrorReporte(null); setReporte(null);
    fetch(`/api/tareas/${id}`, { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<TareaDto>) : Promise.reject(new Error())))
      .then(async (datos) => {
        if (!activo) return; setTarea(datos);
        try {
          const rr = await fetch(`/api/reportes/${datos.reporteId}`, { credentials: "include" });
          if (!rr.ok) throw new Error(); const datosReporte = (await rr.json()) as Reporte; if (activo) setReporte(datosReporte);
        } catch { if (activo) setErrorReporte("No se pudo cargar la información del reporte de origen."); }
      })
      .catch(() => { if (activo) { setTarea(null); setError("No se pudo cargar la tarea. Puede que el identificador no exista."); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [id, intento]);

  // Live view of the crew's progress: the COE watches this task while the cuadrilla moves it.
  const refrescarTarea = useCallback(async () => {
    if (!id || enAccionRef.current) return; // never race a change sent from this screen
    try {
      const r = await fetch(`/api/tareas/${id}`, { credentials: "include", cache: "no-store" });
      if (!r.ok) return; // 401/403/500: keep what is on screen
      const datos = (await r.json()) as TareaDto;
      setTarea((actual) => {
        if (actual && retrocede(actual.estado, datos.estado)) return actual;
        return datos;
      });
      setActualizadoEn(new Date());
    } catch {
      // A failed tick is not fatal: the screen keeps the data it already shows.
    }
  }, [id]);

  useRefrescoEnVivo(refrescarTarea, 10_000);

  async function avanzar(estado: "EnCamino" | "Resuelto") {
    if (!id || accion) return; setAccion(estado); setMensaje(null); enAccionRef.current = true;
    try {
      const respuesta = await fetch(`/api/tareas/${id}/estado`, { method: "PATCH", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ estado, observacion: null }) });
      if (!respuesta.ok) throw new Error(); const actualizada = (await respuesta.json()) as TareaDto; setTarea(actualizada);
      setMensaje({ tipo: "exito", texto: estado === "EnCamino" ? "La tarea se marcó en camino." : "La tarea se marcó como resuelta." });
      mostrarAviso(estado === "EnCamino" ? "Tarea en camino" : "¡Tarea resuelta!");
    } catch { setMensaje({ tipo: "error", texto: "No se pudo actualizar el estado. Intentá nuevamente." }); mostrarAviso("No se pudo actualizar el estado", "error"); }
    finally { enAccionRef.current = false; setAccion(null); }
  }

  if (cargando) return <EsqueletoLista filas={2} etiqueta="Cargando la tarea" />;

  if (error || !tarea) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Detalle de tarea</h1>
        <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4 text-sm">
          <p className="font-medium">No se pudo cargar la tarea</p><p className="mt-1 text-slate-600">{error ?? "No hay una tarea con ese identificador."}</p>
          <div className="mt-3 flex gap-2"><button type="button" onClick={() => setIntento((v) => v + 1)} className="tp-boton tp-boton-secundario">Reintentar</button>
          <Link href="/cuadrilla/mis-tareas" className="tp-boton tp-boton-secundario">Volver a mis tareas</Link></div>
        </div>
      </section>
    );
  }

  const nivel = reporte ? nivelParaClasificacion(reporte.nivel) : null;
  const puedeMarcarEnCamino = tarea.estado === "Libre";
  const puedeMarcarResuelta = tarea.estado !== "Resuelto";
  const historial = tarea.historial ?? [];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Detalle de tarea</h1>
        <p className="flex items-center gap-3 text-xs text-slate-500">
          <span aria-live="polite">{actualizadoEn ? `Actualizado ${actualizadoEn.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Actualizando…"}</span>
          <button type="button" onClick={() => void refrescarTarea()} className="rounded-md border border-[var(--color-menta)] px-2 py-1 hover:bg-slate-100">Actualizar ahora</button>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-2 rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">{numeroReporte(tarea.reporteNumero)}</p>
            <span className={`pildora ${claseEstado(etiquetaEstado(tarea.estado))}`}>{etiquetaEstado(tarea.estado)}</span>
            <h2 className="text-lg font-semibold">{tarea.descripcion}</h2>
            <p className="text-sm text-slate-600">{reporte ? ubicacionReporte(reporte) : "Ubicación no disponible"}</p>
            <p className="text-xs text-slate-500">Creada: {formatearFecha(tarea.createdAt)}</p>
            {tarea.cuadrillaNombre && <p className="text-xs text-slate-500">Cuadrilla: {tarea.cuadrillaNombre}</p>}
          </div>

          {/* zona */}
          <div className="space-y-2 rounded-lg border border-[var(--color-menta)] bg-white p-4">
            <h2 className="text-sm font-semibold">Zona del reporte</h2>
            {errorReporte ? <p className="text-sm text-slate-500">{errorReporte}</p> : reporte ? (
              <>
                {reporte.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={reporte.fotoUrl} alt="Foto del reporte de origen" className="mx-auto block max-h-48 w-auto max-w-full rounded-md object-contain" />
                ) : <p className="text-sm text-slate-500">Sin foto disponible</p>}
                <div className="h-48 overflow-hidden rounded-md"><MapaPunto punto={reporte.lat != null && reporte.lng != null ? [reporte.lat, reporte.lng] : null} alElegir={() => {}} /></div>
              </>
            ) : <p className="text-sm text-slate-500">Cargando datos del reporte.</p>}
          </div>

          {mensaje && <p className={`rounded-md px-3 py-2 text-sm ${mensaje.tipo === "exito" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`} role="alert">{mensaje.texto}</p>}

          <div className="flex flex-wrap gap-2">
            {puedeMarcarEnCamino && <button type="button" onClick={() => avanzar("EnCamino")} disabled={accion !== null} className="tp-boton tp-boton-primario">{accion === "EnCamino" ? "Marcando…" : "Marcar en camino"}</button>}
            {puedeMarcarResuelta && <button type="button" onClick={() => avanzar("Resuelto")} disabled={accion !== null} className="tp-boton tp-boton-secundario">{accion === "Resuelto" ? "Marcando…" : "Marcar como resuelta"}</button>}
            {tarea.estado === "Resuelto" && <Link href={`/cuadrilla/tareas/${id}/resuelta`} className="tp-boton tp-boton-secundario">Ver resumen de la tarea</Link>}
            <Link href="/cuadrilla/mis-tareas" className="tp-boton tp-boton-secundario">Volver a mis tareas</Link>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4"><h2 className="text-sm font-semibold">Instrucciones</h2><p className="mt-1 text-sm">{tarea.instrucciones ?? "Esta tarea no tiene instrucciones cargadas."}</p><p className="mt-2 text-xs text-slate-500">Asignada: {tarea.asignadaEn ? formatearFecha(tarea.asignadaEn) : "Sin fecha de asignación"}</p></div>
          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4"><h2 className="text-sm font-semibold">Clasificación del reporte</h2>{nivel ? <span className={`pildora mt-1 ${claseClasificacion(nivel)}`}>{nivel}</span> : <p className="mt-1 text-sm">Sin clasificar</p>}<p className="mt-2 text-xs text-slate-500">La clasificación orienta a la cuadrilla; no reemplaza la evaluación en el lugar.</p></div>
          <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4"><h2 className="text-sm font-semibold">Historial de estados</h2>{historial.length === 0 ? <p className="mt-1 text-sm text-slate-500">Todavía no hay cambios registrados.</p> : (
            <ul className="mt-2 space-y-2">{historial.map((c) => (<li key={c.id} className="border-l-2 border-[var(--color-menta)] pl-3 text-sm"><span className="block text-xs text-slate-500">{formatearFecha(c.cambiadoEn)}</span><span>{c.estadoAnterior ? `${etiquetaEstado(c.estadoAnterior)} → ${etiquetaEstado(c.estadoNuevo)}` : etiquetaEstado(c.estadoNuevo)}</span>{c.observacion && <span className="block text-xs text-slate-500">{c.observacion}</span>}</li>))}</ul>
          )}</div>
        </div>
      </div>
    </section>
  );
}
