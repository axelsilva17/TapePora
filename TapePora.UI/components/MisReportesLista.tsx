"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { claseClasificacion } from "@/components/Pildora";
import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";
import { avisarCambio, estadoPermisoAvisos, pedirPermisoAvisos, prepararSonido, type EstadoPermisoAvisos } from "@/lib/avisos";
import { descripcionReporte, etiquetaSeguimiento, noticeForTareaEstado, numeroReporte, ubicacionReporte, type StatusNotice } from "@/lib/seguimiento";
import { NoticeList } from "@/components/SeguimientoReporteEnVivo";
import type { Reporte } from "@/lib/types";

const mapaNivel: Record<string, string> = { SinClasificar: "Sin clasificar", SePuedePasar: "Se puede pasar", Precaucion: "Precaución", NoSePuedePasar: "No se puede pasar" };

function formatearFecha(iso?: string): string { if (!iso) return "Fecha no disponible"; const f = new Date(iso); if (Number.isNaN(f.getTime())) return "Fecha no disponible"; return f.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }

export default function MisReportesLista({ reportes }: { reportes: Reporte[] }) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);
  const [liveReports, setLiveReports] = useState<Reporte[]>(reportes);
  const [notices, setNotices] = useState<StatusNotice[]>([]);
  const [sourceReports, setSourceReports] = useState<Reporte[]>(reportes);
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);
  const [permiso, setPermiso] = useState<EstadoPermisoAvisos | null>(null);

  // Adopt a newer list rendered by the server without an extra effect render.
  if (sourceReports !== reportes) {
    setSourceReports(reportes);
    setLiveReports(reportes);
  }

  const refreshReports = useCallback(async () => {
    const respuesta = await fetch("/api/reportes/mios", { credentials: "include" });
    if (!respuesta.ok) return; // 401/500: keep the list already on screen.
    const datos: unknown = await respuesta.json();
    if (!Array.isArray(datos)) return;
    const siguiente = datos as Reporte[];
    const previousStates = new Map(liveReports.map((r) => [r.id, r.tareaEstado ?? null]));
    const nuevos: StatusNotice[] = [];
    for (const reporte of siguiente) {
      if ((previousStates.get(reporte.id) ?? null) === (reporte.tareaEstado ?? null)) continue;
      const aviso = noticeForTareaEstado(reporte.id, reporte.tareaEstado, descripcionReporte(reporte));
      if (aviso) nuevos.push(aviso);
    }
    setLiveReports(siguiente);
    setUltimaActualizacion(new Date());
    setPermiso(estadoPermisoAvisos());
    if (nuevos.length === 0) return;
    // A real change: tone, vibration, and a system notification when the page is hidden.
    avisarCambio(
      "TapePora",
      nuevos.length === 1 ? nuevos[0].message : `${nuevos.length} reportes tuyos cambiaron de estado`,
    );
    setNotices((actuales) => {
      const knownKeys = new Set(actuales.map((n) => n.key));
      return [...actuales, ...nuevos.filter((n) => !knownKeys.has(n.key))];
    });
  }, [liveReports]);

  useRefrescoEnVivo(refreshReports, 15_000, { enSegundoPlano: true });

  // Audio needs one user gesture before the browser lets us play the tone later.
  useEffect(() => {
    const desbloquear = () => prepararSonido();
    window.addEventListener("pointerdown", desbloquear, { once: true });
    window.addEventListener("keydown", desbloquear, { once: true });
    return () => {
      window.removeEventListener("pointerdown", desbloquear);
      window.removeEventListener("keydown", desbloquear);
    };
  }, []);

  async function activarAvisos() {
    prepararSonido();
    setPermiso(await pedirPermisoAvisos());
  }

  const dismissNotice = (key: string) => setNotices((actuales) => actuales.filter((n) => n.key !== key));

  const totalPaginas = Math.max(1, Math.ceil(liveReports.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * porPagina;
  const paginados = useMemo(() => liveReports.slice(inicio, inicio + porPagina), [liveReports, inicio, porPagina]);

  return (
    <div className="space-y-4">
      <NoticeList notices={notices} onDismiss={dismissNotice} />

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <label>Por página
          <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }} className="ml-2 rounded-md border border-[var(--color-menta)] px-2 py-1 text-sm text-slate-900">
            {[10, 20, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
        <span className="ml-auto flex flex-wrap items-center gap-3">
          <span aria-live="polite">{ultimaActualizacion ? `Actualizado ${ultimaActualizacion.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Actualizando…"}</span>
          {permiso === "default" ? (
            <button type="button" onClick={() => void activarAvisos()} className="rounded-md border border-[var(--color-menta)] px-2 py-1 hover:bg-slate-100">Activar sonido y avisos</button>
          ) : permiso === "denied" ? (
            <span>Los avisos del sistema están bloqueados en este navegador; el sonido sí funciona con la página abierta.</span>
          ) : null}
          <button type="button" onClick={() => void refreshReports()} className="rounded-md border border-[var(--color-menta)] px-2 py-1 hover:bg-slate-100">Actualizar ahora</button>
        </span>
      </div>

      <ul className="space-y-3">
        {paginados.map((reporte) => {
          const nivelUi = mapaNivel[reporte.nivel ?? ""] ?? "Sin clasificar";
          return (
            <li key={reporte.id} className="rounded-lg border border-[var(--color-menta)] bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row">
                {reporte.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="h-24 w-24 shrink-0 rounded-md object-cover" src={reporte.fotoUrl} alt="Foto del reporte" />
                ) : <div className="h-24 w-24 shrink-0 rounded-md bg-slate-100" aria-hidden="true" />}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-medium">{numeroReporte(reporte.numero)} · {ubicacionReporte(reporte)}</p>
                  <p className="text-xs text-slate-500">{formatearFecha(reporte.createdAt)}</p>
                  <p className="text-xs text-slate-500">Seguimiento: {etiquetaSeguimiento(reporte)}</p>
                  {nivelUi !== "Sin clasificar" ? <span className={`pildora mt-1 ${claseClasificacion(nivelUi)}`}>{nivelUi}</span> : <span className="text-xs text-slate-500">Sin clasificar</span>}
                </div>
                <div className="shrink-0"><Link href={`/reportes/${reporte.id}`} className="rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">Ver</Link></div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 text-sm">
        <button type="button" onClick={() => setPagina((v) => Math.max(1, v - 1))} disabled={paginaActual <= 1} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Anterior</button>
        <span className="text-xs text-slate-500">Página {paginaActual} de {totalPaginas}</span>
        <button type="button" onClick={() => setPagina((v) => Math.min(totalPaginas, v + 1))} disabled={paginaActual >= totalPaginas} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Siguiente</button>
      </div>
    </div>
  );
}
