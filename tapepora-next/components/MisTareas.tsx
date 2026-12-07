"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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

const estadoLabel: Record<string, string> = { Libre: "Sin iniciar", EnCamino: "En camino", Resuelto: "Resuelto" };

function numeroReporte(numero?: number | null): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function TarjetaTarea({ tarea, onAvanzar, ocupada }: { tarea: TareaDto; onAvanzar: (id: string, estado: "EnCamino" | "Resuelto") => void; ocupada: boolean }) {
  const siguiente = tarea.estado === "Libre" ? "EnCamino" : tarea.estado === "EnCamino" ? "Resuelto" : null;
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold text-slate-500">{numeroReporte(tarea.reporteNumero)}</p>
      <h3 className="font-semibold">{tarea.descripcion}</h3>
      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs">{estadoLabel[tarea.estado] ?? tarea.estado}</span>
      {tarea.instrucciones && <p className="text-sm text-slate-600">{tarea.instrucciones}</p>}
      <p className="text-xs text-slate-500">Creada: {formatearFecha(tarea.createdAt)}</p>
      <div className="flex flex-col gap-2">
        {siguiente && (
          <button type="button" onClick={() => onAvanzar(tarea.id, siguiente)} disabled={ocupada} className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60">
            {siguiente === "EnCamino" ? "Marcar en camino" : "Marcar resuelta"}
          </button>
        )}
        <Link href={`/cuadrilla/tareas/${tarea.id}`} className="text-sm underline">Ver detalle</Link>
      </div>
    </div>
  );
}

export default function MisTareas() {
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [accionId, setAccionId] = useState<string | null>(null);

  async function avanzar(id: string, estado: "EnCamino" | "Resuelto") {
    if (accionId) return;
    setAccionId(id);
    try {
      const respuesta = await fetch(`/api/tareas/${id}/estado`, { method: "PATCH", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ estado, observacion: null }) });
      if (!respuesta.ok) throw new Error();
      const actualizada = (await respuesta.json()) as TareaDto;
      setTareas((actual) => actual.map((t) => (t.id === id ? actualizada : t)));
    } catch { setError("No se pudo actualizar la tarea. Intentá nuevamente."); }
    finally { setAccionId(null); }
  }

  useEffect(() => {
    let activo = true;
    setCargando(true); setError(null);
    fetch("/api/tareas/mias", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<TareaDto[]>) : Promise.reject(new Error())))
      .then((lista) => { if (activo) setTareas(lista); })
      .catch(() => { if (activo) { setTareas([]); setError("No se pudieron cargar tus tareas. Intentá nuevamente."); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [intento]);

  const pendientes = tareas.filter((t) => t.estado !== "Resuelto");
  const resueltas = tareas.filter((t) => t.estado === "Resuelto");

  if (cargando) return <p className="py-8 text-center text-sm text-slate-500" aria-busy="true">Cargando…</p>;

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Mis tareas</h1>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Tareas de tu cuadrilla</h2>
        <p className="text-sm text-slate-600">Las tareas asignadas aparecen acá con su estado actual.</p>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-medium">No se pudieron cargar tus tareas</p><p className="mt-1 text-slate-600">{error}</p>
          <button type="button" onClick={() => setIntento((v) => v + 1)} className="mt-3 rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100">Reintentar</button>
        </div>
      ) : tareas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm">
          <p className="font-medium">No hay tareas asignadas a tu cuadrilla</p>
          <p className="mt-1 text-slate-500">Cuando el centro de operaciones asigne una tarea, vas a verla en este listado.</p>
          <Link href="/cuadrilla/mi-perfil" className="mt-3 inline-block rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100">Ir a mi perfil</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Pendientes ({pendientes.length})</h2>
            {pendientes.length === 0 ? <p className="text-sm text-slate-500">No hay tareas pendientes en este momento.</p>
              : pendientes.map((t) => <TarjetaTarea key={t.id} tarea={t} onAvanzar={avanzar} ocupada={accionId !== null} />)}
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Resueltas ({resueltas.length})</h2>
            {resueltas.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay tareas resueltas.</p>
              : <div className="space-y-3 opacity-70">{resueltas.map((t) => <TarjetaTarea key={t.id} tarea={t} onAvanzar={avanzar} ocupada={accionId !== null} />)}</div>}
          </div>
        </div>
      )}

      <Link href="/cuadrilla/mi-perfil" className="inline-block rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">Volver a mi perfil</Link>
    </section>
  );
}
