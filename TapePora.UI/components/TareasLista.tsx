"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { claseEstado } from "@/components/Pildora";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

export interface TareaDto {
  id: string; reporteId: string; reporteNumero: number | null; reporteEstado: string; descripcion: string;
  instrucciones: string | null; cuadrillaId: string | null; cuadrillaNombre: string | null; estado: EstadoTareaApi;
  idUsuarios: string | null; asignadaEn: string | null; createdAt: string;
}

const estadoLabel: Record<EstadoTareaApi, string> = { Libre: "Sin iniciar", EnCamino: "En camino", Resuelto: "Resuelto" };

function numeroReporte(numero: number | null | undefined): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function formatearFecha(iso?: string): string { if (!iso) return "Fecha no disponible"; const f = new Date(iso); if (Number.isNaN(f.getTime())) return "Fecha no disponible"; return f.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }); }

export default function TareasLista({ tareas }: { tareas: TareaDto[] }) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);

  const totalPaginas = Math.max(1, Math.ceil(tareas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * porPagina;
  const paginados = useMemo(() => tareas.slice(inicio, inicio + porPagina), [tareas, inicio, porPagina]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <label>Por página
          <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }} className="ml-2 rounded-md border border-[var(--color-menta)] px-2 py-1 text-sm text-slate-900">
            {[10, 20, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-menta)] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-menta)] bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th scope="col" className="px-4 py-3">Tarea</th><th scope="col" className="px-4 py-3">Descripción</th><th scope="col" className="px-4 py-3">Cuadrilla</th><th scope="col" className="px-4 py-3">Estado</th><th scope="col" className="px-4 py-3">Creada</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginados.map((tarea) => (
              <tr key={tarea.id} className={`hover:bg-slate-50 ${tarea.estado === "Resuelto" ? "opacity-70" : ""}`}>
                <td className="px-4 py-3"><Link href={`/tareas/${tarea.id}`} className="font-medium hover:underline">{numeroReporte(tarea.reporteNumero)}</Link></td>
                <td className="max-w-xs truncate px-4 py-3">{tarea.descripcion || "Sin descripción"}</td>
                <td className="px-4 py-3">{tarea.cuadrillaNombre ?? "Sin cuadrilla"}</td>
                <td className="px-4 py-3"><span className={`pildora ${claseEstado(estadoLabel[tarea.estado] ?? tarea.estado)}`}>{estadoLabel[tarea.estado] ?? tarea.estado}</span></td>
                <td className="px-4 py-3 text-slate-500">{formatearFecha(tarea.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm">
        <button type="button" onClick={() => setPagina((v) => Math.max(1, v - 1))} disabled={paginaActual <= 1} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Anterior</button>
        <span className="text-xs text-slate-500">Página {paginaActual} de {totalPaginas}</span>
        <button type="button" onClick={() => setPagina((v) => Math.min(totalPaginas, v + 1))} disabled={paginaActual >= totalPaginas} className="rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-slate-100 disabled:opacity-50">Siguiente</button>
      </div>
    </div>
  );
}
