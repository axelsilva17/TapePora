"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { claseClasificacion } from "@/components/Pildora";

import type { Reporte } from "@/lib/types";

const mapaNivel: Record<string, string> = { SinClasificar: "Sin clasificar", SePuedePasar: "Se puede pasar", Precaucion: "Precaución", NoSePuedePasar: "No se puede pasar" };

function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function ubicacionReporte(reporte: Reporte): string { const d = reporte.direccion?.trim(); if (d) return d; if (reporte.lat != null && reporte.lng != null) return `${reporte.lat}, ${reporte.lng}`; return "Sin ubicación escrita"; }
function etiquetaSeguimiento(reporte: Reporte): string { if (reporte.tareaEstado === "Resuelto") return "Resuelta"; if (reporte.tareaEstado === "EnCamino") return "Cuadrilla en camino"; if (reporte.tareaEstado === "Libre") return "Tarea asignada"; if (reporte.estado === "Clasificado") return "Clasificada"; return "Recibida"; }
function formatearFecha(iso?: string): string { if (!iso) return "Fecha no disponible"; const f = new Date(iso); if (Number.isNaN(f.getTime())) return "Fecha no disponible"; return f.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }

export default function MisReportesLista({ reportes }: { reportes: Reporte[] }) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);

  const totalPaginas = Math.max(1, Math.ceil(reportes.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * porPagina;
  const paginados = useMemo(() => reportes.slice(inicio, inicio + porPagina), [reportes, inicio, porPagina]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <label>Por página
          <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }} className="ml-2 rounded-md border border-[var(--color-menta)] px-2 py-1 text-sm text-slate-900">
            {[10, 20, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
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
