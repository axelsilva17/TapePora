"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { claseEstado } from "@/components/Pildora";
import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";
import { obtenerPanel, type TareaPanel } from "@/lib/panel";
import { mostrarAviso } from "@/lib/avisoFlotante";
import { EsqueletoLista } from "@/components/Esqueleto";
import { EstadoVacio } from "@/components/EstadoVacio";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

interface TareaDto {
  id: string; reporteId: string; reporteNumero: number | null; reporteEstado: string; descripcion: string;
  instrucciones: string | null; cuadrillaId: string | null; cuadrillaNombre: string | null; estado: EstadoTareaApi;
  idUsuarios: string | null; asignadaEn: string | null; createdAt: string;
}

// --- Orden de visita (persistido por el COE; cuadrilla lee + marca visitada) ---
interface ParadaVisitaDto { reporteId: string; tareaId: string; orden: number; nombreCalle: string | null; visitado: boolean }
interface OrdenVisitaDto { cuadrillaId: string; turno: string; paradas: ParadaVisitaDto[] }
const TURNO_ORDEN_VISITA = "General";

const estadoLabel: Record<string, string> = { Libre: "Sin iniciar", EnCamino: "En camino", Resuelto: "Resuelto" };

/** Cuadrilla live cadence: one lightweight panel call every 30 seconds. */
const INTERVALO_REFRESCO_MS = 30_000;

function numeroReporte(numero?: number | null): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// The live panel serializes the task state by name; any other value counts as not started.
function estadoTareaDesdePanel(estado: string): EstadoTareaApi {
  if (estado === "EnCamino" || estado === "Resuelto") return estado;
  return "Libre";
}

function tareaDesdePanel(tarea: TareaPanel): TareaDto {
  return {
    id: tarea.id,
    reporteId: tarea.reporteId,
    reporteNumero: tarea.reporteNumero,
    reporteEstado: tarea.reporteEstado,
    descripcion: tarea.descripcion,
    instrucciones: tarea.instrucciones,
    cuadrillaId: tarea.cuadrillaId,
    cuadrillaNombre: tarea.cuadrillaNombre,
    estado: estadoTareaDesdePanel(tarea.estado),
    idUsuarios: tarea.idUsuarios,
    asignadaEn: tarea.asignadaEn,
    createdAt: tarea.createdAt,
  };
}

function fechaTareaMs(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * In-place merge of a live panel payload: the rows already on screen keep their place and
 * adopt the new state, the tasks the COE just assigned are appended, and the row with an
 * action in flight is left untouched. The result keeps the load order (newest first) so a
 * refreshed list looks exactly like the same list after a page reload.
 */
function fusionarTareas(actuales: TareaDto[], recibidas: TareaDto[], enAccion: string | null): TareaDto[] {
  const porId = new Map(recibidas.map((tarea) => [tarea.id, tarea] as const));
  const fusionadas: TareaDto[] = [];
  for (const actual of actuales) {
    const recibida = porId.get(actual.id);
    if (!recibida) continue; // already gone on the server
    porId.delete(actual.id);
    fusionadas.push(actual.id === enAccion ? actual : recibida);
  }
  for (const recibida of recibidas) if (porId.has(recibida.id)) fusionadas.push(recibida);
  return fusionadas.sort((a, b) => fechaTareaMs(b.createdAt) - fechaTareaMs(a.createdAt));
}

function TarjetaTarea({ tarea, onAvanzar, ocupada }: { tarea: TareaDto; onAvanzar: (id: string, estado: "EnCamino" | "Resuelto") => void; ocupada: boolean }) {
  const siguiente = tarea.estado === "Libre" ? "EnCamino" : tarea.estado === "EnCamino" ? "Resuelto" : null;
  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-menta)] bg-white p-4">
      <p className="text-xs font-semibold text-slate-500">{numeroReporte(tarea.reporteNumero)}</p>
      <h3 className="font-semibold">{tarea.descripcion}</h3>
      <span className={`pildora ${claseEstado(estadoLabel[tarea.estado] ?? tarea.estado)}`}>{estadoLabel[tarea.estado] ?? tarea.estado}</span>
      {tarea.instrucciones && <p className="text-sm text-slate-600">{tarea.instrucciones}</p>}
      <p className="text-xs text-slate-500">Creada: {formatearFecha(tarea.createdAt)}</p>
      <div className="flex flex-col gap-2">
        {siguiente && (
          <button type="button" onClick={() => onAvanzar(tarea.id, siguiente)} disabled={ocupada} className="tp-boton tp-boton-primario">
            {siguiente === "EnCamino" ? "Marcar en camino" : "Marcar resuelta"}
          </button>
        )}
        <Link href={`/cuadrilla/tareas/${tarea.id}`} className="text-sm underline">Ver detalle</Link>
      </div>
    </div>
  );
}

function Paginador({ pagina, total, onCambiar, etiqueta }: { pagina: number; total: number; onCambiar: (pagina: number) => void; etiqueta: string }) {
  return (
    <nav aria-label={`Paginación de ${etiqueta}`} className="flex items-center justify-between gap-2 pt-1">
      <button type="button" onClick={() => onCambiar(pagina - 1)} disabled={pagina <= 1} className="tp-boton tp-boton-secundario">Anterior</button>
      <span className="text-xs text-slate-500">Página {pagina} de {total}</span>
      <button type="button" onClick={() => onCambiar(pagina + 1)} disabled={pagina >= total} className="tp-boton tp-boton-secundario">Siguiente</button>
    </nav>
  );
}

export default function MisTareas() {
  const { usuario } = useAutenticacion();
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const tareasRef = useRef<TareaDto[]>([]);
  const accionIdRef = useRef<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [accionId, setAccionId] = useState<string | null>(null);
  // orden de visita persistido por el COE; cuadrilla lee + marca visitada
  const [ordenVisita, setOrdenVisita] = useState<OrdenVisitaDto | null>(null);
  const [cargandoOrden, setCargandoOrden] = useState(false);
  const [errorOrden, setErrorOrden] = useState<string | null>(null);
  const [errorMarcar, setErrorMarcar] = useState<string | null>(null);
  const [accionParada, setAccionParada] = useState<string | null>(null);
  const [intentoOrden, setIntentoOrden] = useState(0);
  // paginación client-side
  const [porPagina, setPorPagina] = useState(20);
  const [paginaPendientes, setPaginaPendientes] = useState(1);
  const [paginaResueltas, setPaginaResueltas] = useState(1);

  // Single write path for the task list so the live refresh always merges against what is shown.
  const aplicarTareas = useCallback((siguiente: TareaDto[]) => { tareasRef.current = siguiente; setTareas(siguiente); }, []);

  async function avanzar(id: string, estado: "EnCamino" | "Resuelto") {
    if (accionId) return;
    accionIdRef.current = id;
    setAccionId(id);
    try {
      const respuesta = await fetch(`/api/tareas/${id}/estado`, { method: "PATCH", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ estado, observacion: null }) });
      if (!respuesta.ok) throw new Error();
      const actualizada = (await respuesta.json()) as TareaDto;
      aplicarTareas(tareasRef.current.map((t) => (t.id === id ? actualizada : t)));
      mostrarAviso(estado === "EnCamino" ? "Avisaste que van en camino" : "¡Tarea resuelta! Buen trabajo");
    } catch { setError("No se pudo actualizar la tarea. Intentá nuevamente."); mostrarAviso("No se pudo actualizar la tarea", "error"); }
    finally { accionIdRef.current = null; setAccionId(null); }
  }

  useEffect(() => {
    let activo = true;
    setCargando(true); setError(null);
    fetch("/api/tareas/mias", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<TareaDto[]>) : Promise.reject(new Error())))
      .then((lista) => { if (activo) aplicarTareas(lista); })
      .catch(() => { if (activo) { aplicarTareas([]); setError("No se pudieron cargar tus tareas. Intentá nuevamente."); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [intento, aplicarTareas]);

  // Live refresh: a failed or unexpected panel read keeps the lists already on screen, and an
  // action in flight is never overwritten. The panel payload is role-aware, so only the
  // cuadrilla view reads it as "mis tareas".
  const refrescarTareas = useCallback(async () => {
    if (usuario?.rol !== "Cuadrilla") return;
    const panel = await obtenerPanel();
    if (panel === null) return; // 401/500 or unexpected body: keep the current rows.
    const fusionadas = fusionarTareas(tareasRef.current, panel.tareas.map(tareaDesdePanel), accionIdRef.current);
    aplicarTareas(fusionadas);
    // Pending and resolved keep their own page: it only moves when that page no longer exists.
    const pendientesVivas = fusionadas.filter((t) => t.estado !== "Resuelto").length;
    const resueltasVivas = fusionadas.length - pendientesVivas;
    setPaginaPendientes((pagina) => Math.min(pagina, Math.max(1, Math.ceil(pendientesVivas / porPagina))));
    setPaginaResueltas((pagina) => Math.min(pagina, Math.max(1, Math.ceil(resueltasVivas / porPagina))));
  }, [usuario?.rol, porPagina, aplicarTareas]);

  useRefrescoEnVivo(refrescarTareas, INTERVALO_REFRESCO_MS);

  // cuadrilla propia derivada de las tareas (no se inventa id)
  const cuadrillaId = tareas.find((t) => t.cuadrillaId)?.cuadrillaId ?? null;

  // cargar orden de visita guardado por el COE para esta cuadrilla + turno
  useEffect(() => {
    if (!cuadrillaId) { setOrdenVisita(null); setErrorOrden(null); return; }
    let activo = true; setCargandoOrden(true); setErrorOrden(null);

    fetch(`/api/tareas/orden-visita/${cuadrillaId}?turno=${encodeURIComponent(TURNO_ORDEN_VISITA)}`, { credentials: "include" })
      .then((r) => {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<OrdenVisitaDto>;
      })
      .then((orden) => { if (activo) setOrdenVisita(orden); })
      .catch(() => { if (activo) { setOrdenVisita(null); setErrorOrden("No se pudo cargar el orden de visita. Intentá nuevamente."); } })
      .finally(() => { if (activo) setCargandoOrden(false); });
    return () => { activo = false; };
  }, [cuadrillaId, intentoOrden]);

  const tareaPorId = new Map(tareas.map((t) => [t.id, t] as const));

  async function marcarVisitada(parada: ParadaVisitaDto) {
    if (!ordenVisita || accionParada) return;
    const clave = `${parada.reporteId}:${parada.tareaId}`;
    setAccionParada(clave); setErrorMarcar(null);
    try {
      const respuesta = await fetch(
        `/api/tareas/orden-visita/${ordenVisita.cuadrillaId}/turno/${encodeURIComponent(ordenVisita.turno)}/paradas/${parada.reporteId}/${parada.tareaId}/visitada`,
        { method: "PATCH", credentials: "include" },
      );
      if (!respuesta.ok) throw new Error(); const actualizada = (await respuesta.json()) as ParadaVisitaDto;
      setOrdenVisita((actual) => actual ? { ...actual, paradas: actual.paradas.map((p) => (p.reporteId === parada.reporteId && p.tareaId === parada.tareaId ? { ...p, visitado: actualizada.visitado } : p)) } : actual);
    } catch { setErrorMarcar("No se pudo marcar la parada como visitada. Intentá nuevamente."); }
    finally { setAccionParada(null); }
  }

  const pendientes = tareas.filter((t) => t.estado !== "Resuelto");
  const resueltas = tareas.filter((t) => t.estado === "Resuelto");

  function paginar<T>(lista: T[], pagina: number): T[] { const p = Math.min(pagina, Math.max(1, Math.ceil(lista.length / porPagina))); return lista.slice((p - 1) * porPagina, p * porPagina); }
  function totalPaginas(lista: unknown[]): number { return Math.max(1, Math.ceil(lista.length / porPagina)); }

  const pendientesPaginadas = paginar(pendientes, paginaPendientes);
  const resueltasPaginadas = paginar(resueltas, paginaResueltas);
  const totalPaginasPendientes = totalPaginas(pendientes);
  const totalPaginasResueltas = totalPaginas(resueltas);
  const paginaPendActual = Math.min(paginaPendientes, totalPaginasPendientes);
  const paginaResActual = Math.min(paginaResueltas, totalPaginasResueltas);

  function cambiarPaginaPendientes(pagina: number) { setPaginaPendientes(Math.max(1, Math.min(pagina, totalPaginasPendientes))); }
  function cambiarPaginaResueltas(pagina: number) { setPaginaResueltas(Math.max(1, Math.min(pagina, totalPaginasResueltas))); }

  if (cargando) return <EsqueletoLista filas={3} etiqueta="Cargando tus tareas" />;

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Mis tareas</h1>

      <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
        <h2 className="text-sm font-semibold">Tareas de tu cuadrilla</h2>
        <p className="text-sm text-slate-600">Las tareas asignadas aparecen acá con su estado actual.</p>
      </div>

      {/* Orden de visita */}
      <section aria-labelledby="orden-visita-titulo" className="space-y-2 rounded-lg border border-[var(--color-menta)] bg-white p-4">
        <h2 id="orden-visita-titulo" className="text-sm font-semibold">Orden de visita</h2>
        {!cuadrillaId ? (
          <p className="text-sm text-slate-600">No hay una cuadrilla con tareas asignadas para cargar un orden de visita.</p>
        ) : cargandoOrden ? (
          <p className="text-sm text-slate-600" role="status">Cargando orden de visita.</p>
        ) : errorOrden ? (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"><p className="font-medium">No se pudo cargar el orden de visita</p><p>{errorOrden}</p>
            <button type="button" onClick={() => setIntentoOrden((v) => v + 1)} className="tp-boton tp-boton-secundario mt-2">Reintentar</button></div>
        ) : ordenVisita === null ? (
          <p className="text-sm text-slate-600">El centro de operaciones todavía no guardó un orden de visita para tu cuadrilla.</p>
        ) : ordenVisita.paradas.length === 0 ? (
          <p className="text-sm text-slate-600">El orden guardado no tiene paradas.</p>
        ) : (
          <>
            <p className="text-xs text-slate-500">{ordenVisita.paradas.filter((p) => p.visitado).length} de {ordenVisita.paradas.length} visitadas</p>
            <ol className="space-y-2">
              {[...ordenVisita.paradas].sort((a, b) => a.orden - b.orden).map((parada) => {
                const tarea = tareaPorId.get(parada.tareaId); const clave = `${parada.reporteId}:${parada.tareaId}`;
                return (
                  <li key={clave} className="flex items-start justify-between gap-3 rounded-md border border-[var(--color-menta)] p-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">{tarea ? numeroReporte(tarea.reporteNumero) : "Reporte sin datos"}</p>
                      {tarea?.descripcion && <p className="truncate font-medium">{tarea.descripcion}</p>}
                      {parada.nombreCalle && <p className="text-xs text-slate-500">{parada.nombreCalle}</p>}
                    </div>
                    {parada.visitado ? <span className="pildora exito">Visitada</span>
                      : <button type="button" disabled={accionParada !== null} onClick={() => marcarVisitada(parada)} className="tp-boton tp-boton-secundario">{accionParada === clave ? "Marcando…" : "Marcar visitada"}</button>}
                  </li>
                );
              })}
            </ol>
          </>
        )}
        {errorMarcar && <p className="text-sm text-red-700" role="alert">{errorMarcar}</p>}
      </section>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-medium">No se pudieron cargar tus tareas</p><p className="mt-1 text-slate-600">{error}</p>
          <button type="button" onClick={() => setIntento((v) => v + 1)} className="tp-boton tp-boton-secundario mt-3">Reintentar</button>
        </div>
      ) : tareas.length === 0 ? (
        <EstadoVacio
          titulo="Tu cuadrilla no tiene tareas"
          texto="Cuando el centro de operaciones te asigne una, aparece acá al toque, sin recargar."
          accion={{ texto: "Ir a mi perfil", href: "/cuadrilla/mi-perfil" }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <h2 className="text-sm font-semibold text-slate-900">Pendientes ({pendientes.length})</h2>
              <label>Por página
                <select value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPaginaPendientes(1); setPaginaResueltas(1); }} className="ml-2 rounded-md border border-[var(--color-menta)] px-2 py-1 text-sm text-slate-900">
                  {[10, 20, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
                </select>
              </label>
            </div>
            {pendientes.length === 0 ? <p className="text-sm text-slate-500">No hay tareas pendientes en este momento.</p>
              : pendientesPaginadas.map((t) => <TarjetaTarea key={t.id} tarea={t} onAvanzar={avanzar} ocupada={accionId !== null} />)}
            {pendientes.length > 0 && (
              <Paginador etiqueta="tareas pendientes" pagina={paginaPendActual} total={totalPaginasPendientes} onCambiar={cambiarPaginaPendientes} />
            )}
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Resueltas ({resueltas.length})</h2>
            {resueltas.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay tareas resueltas.</p>
              : <div className="space-y-3 opacity-70">{resueltasPaginadas.map((t) => <TarjetaTarea key={t.id} tarea={t} onAvanzar={avanzar} ocupada={accionId !== null} />)}</div>}
            {resueltas.length > 0 && (
              <Paginador etiqueta="tareas resueltas" pagina={paginaResActual} total={totalPaginasResueltas} onCambiar={cambiarPaginaResueltas} />
            )}
          </div>
        </div>
      )}

      <Link href="/cuadrilla/mi-perfil" className="tp-boton tp-boton-secundario">Volver a mi perfil</Link>
    </section>
  );
}
