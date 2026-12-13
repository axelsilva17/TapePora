"use client";

import { useCallback, useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";

import type { Reporte } from "@/lib/types";
import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";
import { consultarPanel, mensajeFalloPanel } from "@/lib/panel";

import { UbicacionReporte } from "@/components/UbicacionReporte";
import { Clasificacion, type ClasificacionValor } from "@/components/Pildora";
import { ReporteWorkspacePanel } from "@/components/ReporteWorkspacePanel";

/** COE live cadence: one lightweight panel call every 10 seconds. */
const INTERVALO_REFRESCO_MS = 10_000;

type FiltroClasificacion = "Todos" | "Sin clasificar" | ClasificacionValor;
type FiltroTarea = "Todas" | "Requieren acción" | "Asignadas" | "Resueltas";

const opcionesClasificacion: FiltroClasificacion[] = ["Todos", "Sin clasificar", "Se puede pasar", "Precaución", "No se puede pasar"];
const opcionesTarea: FiltroTarea[] = ["Todas", "Requieren acción", "Asignadas", "Resueltas"];
const mapaNivel: Record<string, string> = { SinClasificar: "Sin clasificar", SePuedePasar: "Se puede pasar", Precaucion: "Precaución", NoSePuedePasar: "No se puede pasar" };

function nivelTexto(nivel?: string | null): string { return mapaNivel[nivel ?? ""] ?? "Sin clasificar"; }
function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }

function formatearFecha(iso: string): string { return new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); }
function formatearFechaCompleta(iso: string): string { return new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
function minutosDesde(iso: string, ahoraMs: number): number | null { const desde = new Date(iso).getTime(); if (Number.isNaN(desde)) return null; return Math.max(0, Math.floor((ahoraMs - desde) / 60000)); }
function formatearEspera(minutos: number | null): string { if (minutos === null) return "sin fecha"; if (minutos < 1) return "recién"; if (minutos < 60) return `${minutos} min`; const horas = Math.floor(minutos / 60); const restoMinutos = minutos % 60; if (horas < 24) return restoMinutos === 0 ? `${horas} h` : `${horas} h ${restoMinutos} min`; const dias = Math.floor(horas / 24); const restoHoras = horas % 24; return restoHoras === 0 ? `${dias} d` : `${dias} d ${restoHoras} h`; }

function normalizarEstadoTarea(estado: unknown): "Libre" | "EnCamino" | "Resuelto" | null { if (estado == null) return null; const valor = String(estado).trim().toLowerCase(); if (!valor) return null; if (valor === "2" || valor.includes("resuelt")) return "Resuelto"; if (valor === "1" || valor.includes("encamino") || valor.includes("en camino") || valor.includes("en_camino")) return "EnCamino"; if (valor === "0" || valor.includes("libre") || valor.includes("asignad")) return "Libre"; return null; }
function etiquetaTarea(estado: unknown): string | null { const normalizado = normalizarEstadoTarea(estado); if (normalizado === "Libre") return "Asignada"; if (normalizado === "EnCamino") return "En camino"; if (normalizado === "Resuelto") return "Resuelta"; return null; }
function esTareaResuelta(estado: unknown): boolean { return normalizarEstadoTarea(estado) === "Resuelto"; }
function coincideFiltroTarea(reporte: Reporte, filtro: FiltroTarea): boolean { if (filtro === "Todas") return true; const normalizado = normalizarEstadoTarea(reporte.tareaEstado); const tieneTarea = Boolean(reporte.tareaId); if (filtro === "Resueltas") return normalizado === "Resuelto"; if (filtro === "Asignadas") return tieneTarea && normalizado !== "Resuelto"; return normalizado !== "Resuelto"; }

function CeldaTarea({ reporte }: { reporte: Reporte }) { const etiqueta = etiquetaTarea(reporte.tareaEstado); if (!reporte.tareaId || !etiqueta) return <span className="tareaVacia" title="Sin tarea">-</span>; if (etiqueta === "Resuelta") return <span className="pildora estadoResuelto">Resuelta</span>; if (etiqueta === "Asignada") return <span className="pildora estadoAsignada">Asignada</span>; return <span className="pildora estadoEnCamino">En camino</span>; }

export default function ReportesLista({ reportes }: { reportes: Reporte[] }) {
  const [filtroClasificacion, setFiltroClasificacion] = useState<FiltroClasificacion>("Todos");
  const [filtroTarea, setFiltroTarea] = useState<FiltroTarea>("Todas");
  const [pagina, setPagina] = useState(1); const [porPagina, setPorPagina] = useState(20);
  const [ahora] = useState(() => Date.now()); const [idSeleccionado, setIdSeleccionado] = useState<string | null>(null);
  const [reportesServidor, setReportesServidor] = useState<Reporte[]>(reportes); const [reportesVivos, setReportesVivos] = useState<Reporte[]>(reportes);
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);
  const [avisoRefresco, setAvisoRefresco] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  // Adopt a newer list rendered by the server without an extra effect render.
  if (reportesServidor !== reportes) { setReportesServidor(reportes); setReportesVivos(reportes); }

  // A failed or unexpected refresh keeps the list already on screen, but says why.
  const refrescarReportes = useCallback(async () => {
    setRefrescando(true);
    try {
      const resultado = await consultarPanel();
      if (resultado.ok) {
        setReportesVivos(resultado.panel.reportes);
        setUltimaActualizacion(new Date());
        setAvisoRefresco(null);
        return;
      }
      setAvisoRefresco(mensajeFalloPanel(resultado.motivo));
    } finally {
      setRefrescando(false);
    }
  }, []);

  // Refresh on mount too: a missing permission must show up right away, not in 10s.
  useRefrescoEnVivo(refrescarReportes, INTERVALO_REFRESCO_MS, { inmediato: true });

  // Filters, order and page stay in their own state: a new report only changes the data.
  const filtrados = useMemo(() => reportesVivos.filter((reporte) => { const nivel = nivelTexto(reporte.nivel); const coincideClasificacion = filtroClasificacion === "Todos" || nivel === filtroClasificacion; return coincideClasificacion && coincideFiltroTarea(reporte, filtroTarea); }), [reportesVivos, filtroClasificacion, filtroTarea]);
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina)); const paginaActual = Math.min(pagina, totalPaginas); const inicio = (paginaActual - 1) * porPagina; const paginados = filtrados.slice(inicio, inicio + porPagina);

  const reporteSeleccionado = reportesVivos.find((reporte) => reporte.id === idSeleccionado) ?? null;

  function abrir(reporteId: string) { setIdSeleccionado(reporteId); }
  function cerrar() { setIdSeleccionado(null); }
  function onClickFila(evento: MouseEvent<HTMLTableRowElement>, reporteId: string) { if ((evento.target as HTMLElement).closest("a,button,input,select,textarea")) return; abrir(reporteId); }
  function onKeyDownFila(evento: KeyboardEvent<HTMLTableRowElement>, reporteId: string) { if (evento.target !== evento.currentTarget) return; if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); abrir(reporteId); } }

  function onCambiarReporte(actualizado: Reporte) {
    setPagina(1);
    cerrar();
  }

  function onCrearTarea(reporteId: string, tarea: unknown) {
    setPagina(1);
    cerrar();
  }

  return (
    <>
      <section className="reportes-page space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--color-menta)] bg-[var(--color-superficie)] p-3">
          <label className="filtro text-xs text-[var(--color-texto-secundario)]">Clasificación<select value={filtroClasificacion} onChange={(e) => { setFiltroClasificacion(e.target.value as FiltroClasificacion); setPagina(1); }} className="filtroSelect ml-2"><option value="Todos">Todos</option>{opcionesClasificacion.slice(1).map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
          <label className="filtro text-xs text-[var(--color-texto-secundario)]">Tarea<select value={filtroTarea} onChange={(e) => { setFiltroTarea(e.target.value as FiltroTarea); setPagina(1); }} className="filtroSelect ml-2"><option value="Todas">Todas</option>{opcionesTarea.slice(1).map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
          <label className="filtro text-xs text-[var(--color-texto-secundario)]">Por página<select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }} className="filtroSelect ml-2">{[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <span className="ml-auto flex items-center gap-3 text-xs text-[var(--color-texto-secundario)]">
            <span>{filtrados.length} reporte{filtrados.length === 1 ? "" : "s"}</span>
            <span aria-live="polite">{ultimaActualizacion ? `Actualizado ${ultimaActualizacion.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Sin actualizar todavía"}</span>
            <button type="button" onClick={() => void refrescarReportes()} disabled={refrescando} className="rounded-md border border-[var(--color-menta)] px-2 py-1 hover:bg-[var(--color-superficie-informativa)] disabled:opacity-50">{refrescando ? "Actualizando…" : "Actualizar ahora"}</button>
          </span>
        </div>

        {avisoRefresco ? <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">{avisoRefresco} Se sigue mostrando la última lista que recibimos.</p> : null}

        <div className="tablaCard rounded-lg border border-[var(--color-menta)] bg-[var(--color-superficie)] p-4">
          <div className="contenedorTabla">
            <table className="tabla" aria-label="Lista de reportes del COE">
              <caption className="ocultoVisualmente">Reportes recibidos, filtrables por clasificación y tarea, ordenables por llegada</caption>
              <thead><tr><th scope="col" className="colIdentificador">N° de reporte</th><th scope="col">Dirección</th><th scope="col" className="colClasificacion">Clasificación</th><th scope="col" className="colLlegada">Llegada</th><th scope="col" className="colTarea">Tarea</th></tr></thead>
              <tbody>
                {paginados.length === 0 ? <tr className="filaVacia"><td colSpan={5}>{reportesVivos.length === 0 ? "No hay reportes cargados." : "No hay reportes con esos filtros."}</td></tr> : paginados.map((reporte) => {
                  const nivelUi = nivelTexto(reporte.nivel); const esperaMinutos = reporte.tareaId ? null : minutosDesde(reporte.createdAt ?? "", ahora); const esperaCritica = esperaMinutos !== null && esperaMinutos >= 1440; const seleccionado = reporte.id === idSeleccionado; const createdAt = reporte.createdAt ?? "";
                  return <tr key={reporte.id} className={[ "fila", seleccionado ? "filaSeleccionada" : "", esTareaResuelta(reporte.tareaEstado) ? "filaResuelta" : "" ].filter(Boolean).join(" ")} tabIndex={0} role="link" aria-current={seleccionado ? "true" : undefined} onClick={(e) => onClickFila(e, reporte.id)} onKeyDown={(e) => onKeyDownFila(e, reporte.id)}>
                    <td className="identificador" data-label="N° de reporte" title={reporte.id} aria-label={`Identificador del reporte ${numeroReporte(reporte.numero)}`}>{numeroReporte(reporte.numero)}</td>
                    <td data-label="Dirección"><UbicacionReporte reporte={reporte} /></td>
                    <td data-label="Clasificación">{nivelUi === "Sin clasificar" ? <span className="pildora">Sin clasificar</span> : <Clasificacion nivel={nivelUi as ClasificacionValor} />}</td>
                    <td data-label="Llegada"><div className="llegada"><span className="fecha" title={formatearFechaCompleta(createdAt)}>{formatearFecha(createdAt)}</span>{esperaMinutos !== null ? <span className={esperaCritica ? "espera esperaAlerta" : "espera"}>{esperaMinutos < 1 ? "esperando recién llegado" : `esperando ${formatearEspera(esperaMinutos)}`}</span> : null}</div></td>
                    <td data-label="Tarea"><CeldaTarea reporte={reporte} /></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm"><button type="button" onClick={() => setPagina((v) => Math.max(1, v - 1))} disabled={paginaActual <= 1} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-[var(--color-superficie-informativa)] disabled:opacity-50">Anterior</button><span className="text-xs text-[var(--color-texto-secundario)]">Página {paginaActual} de {totalPaginas}</span><button type="button" onClick={() => setPagina((v) => Math.min(totalPaginas, v + 1))} disabled={paginaActual >= totalPaginas} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-[var(--color-superficie-informativa)] disabled:opacity-50">Siguiente</button></div>
      </section>

      {idSeleccionado && reporteSeleccionado && typeof document !== "undefined" ? createPortal((
        <div className="reporte-modal-backdrop" role="presentation" onClick={cerrar}>
          <div className="reporte-modal" role="dialog" aria-modal="true" aria-label="Opciones del reporte" onClick={(evento) => evento.stopPropagation()}>
            <button type="button" className="reporte-modal-close" aria-label="Cerrar" onClick={cerrar}>✕</button>
            <ReporteWorkspacePanel
              reporte={reporteSeleccionado}
              onCambiarReporte={onCambiarReporte}
              onCrearTarea={onCrearTarea}
            />
            <div className="reporte-modal-full">
              <a href={`/reportes/${reporteSeleccionado.id}`} className="inline-flex items-center gap-1 text-sm text-[var(--color-primario)] hover:underline">Ver detalle completo →</a>
            </div>
          </div>
        </div>
      ), document.body) : null}
    </>
  );
}
