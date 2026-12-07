"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { Reporte } from "@/lib/types";

type FiltroClasificacion = "Todos" | "Sin clasificar" | "Se puede pasar" | "Precaución" | "No se puede pasar";
type FiltroTarea = "Todas" | "Requieren acción" | "Asignadas" | "Resueltas";

const opcionesClasificacion: FiltroClasificacion[] = ["Todos", "Sin clasificar", "Se puede pasar", "Precaución", "No se puede pasar"];
const opcionesTarea: FiltroTarea[] = ["Todas", "Requieren acción", "Asignadas", "Resueltas"];

const mapaNivel: Record<string, string> = { SinClasificar: "Sin clasificar", SePuedePasar: "Se puede pasar", Precaucion: "Precaución", NoSePuedePasar: "No se puede pasar" };

function nivelTexto(nivel?: string | null): string { return mapaNivel[nivel ?? ""] ?? "Sin clasificar"; }
function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function ubicacionReporte(reporte: Reporte): string { const d = reporte.direccion?.trim(); if (d) return d; if (reporte.lat != null && reporte.lng != null) return `${reporte.lat}, ${reporte.lng}`; return "Sin ubicación"; }

function normalizarEstadoTarea(estado: unknown): string | null { if (estado == null) return null; const v = String(estado).trim(); return v.length > 0 ? v : null; }

function coincideFiltroTarea(reporte: Reporte, filtro: FiltroTarea): boolean {
  if (filtro === "Todas") return true; const normalizado = normalizarEstadoTarea(reporte.tareaEstado); const tieneTarea = Boolean(reporte.tareaId);
  if (filtro === "Resueltas") return normalizado === "Resuelto"; if (filtro === "Asignadas") return tieneTarea && normalizado !== "Resuelto"; return normalizado !== "Resuelto";
}

export default function ReportesLista({ reportes }: { reportes: Reporte[] }) {
  const [filtroClasificacion, setFiltroClasificacion] = useState<FiltroClasificacion>("Todos");
  const [filtroTarea, setFiltroTarea] = useState<FiltroTarea>("Todas");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);

  const filtrados = useMemo(() => {
    return reportes.filter((reporte) => {
      const nivel = nivelTexto(reporte.nivel);
      const coincideClasificacion = filtroClasificacion === "Todos" || nivel === filtroClasificacion;
      const coincideTarea = coincideFiltroTarea(reporte, filtroTarea);
      return coincideClasificacion && coincideTarea;
    });
  }, [reportes, filtroClasificacion, filtroTarea]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * porPagina;
  const paginados = filtrados.slice(inicio, inicio + porPagina);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <label className="text-xs text-slate-500">Clasificación
          <select value={filtroClasificacion} onChange={(e) => { setFiltroClasificacion(e.target.value as FiltroClasificacion); setPagina(1); }} className="ml-2 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900">
            {opcionesClasificacion.map((o) => (<option key={o} value={o}>{o}</option>))}
          </select>
        </label>
        <label className="text-xs text-slate-500">Tarea
          <select value={filtroTarea} onChange={(e) => { setFiltroTarea(e.target.value as FiltroTarea); setPagina(1); }} className="ml-2 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900">
            {opcionesTarea.map((o) => (<option key={o} value={o}>{o}</option>))}
          </select>
        </label>
        <label className="text-xs text-slate-500">Por página
          <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }} className="ml-2 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900">
            {[10, 20, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
        <span className="ml-auto text-xs text-slate-500">{filtrados.length} reporte{filtrados.length === 1 ? "" : "s"}</span>
      </div>

      {paginados.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          {reportes.length === 0 ? "No hay reportes cargados." : "No hay reportes con esos filtros."}
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {paginados.map((reporte) => (
            <li key={reporte.id} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-1 text-xs font-semibold text-slate-500">{numeroReporte(reporte.numero)}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/reportes/${reporte.id}`} className="block font-medium hover:underline">{reporte.descripcion || "Reporte sin descripción"}</Link>
                <p className="truncate text-sm text-slate-500">{[reporte.estado, reporte.direccion].filter(Boolean).join(" · ") || ubicacionReporte(reporte)}</p>
                <p className="mt-1 text-xs text-slate-500">Clasificación: {nivelTexto(reporte.nivel)} · Tarea: {reporte.tareaEstado ?? "Sin tarea"}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* paginador */}
      <div className="flex items-center justify-between gap-3 text-sm">
        <button type="button" onClick={() => setPagina((v) => Math.max(1, v - 1))} disabled={paginaActual <= 1} className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Anterior</button>
        <span className="text-xs text-slate-500">Página {paginaActual} de {totalPaginas}</span>
        <button type="button" onClick={() => setPagina((v) => Math.min(totalPaginas, v + 1))} disabled={paginaActual >= totalPaginas} className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Siguiente</button>
      </div>
    </div>
  );
}
