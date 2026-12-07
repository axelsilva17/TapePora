"use client";

import { useEffect, useMemo, useState } from "react";

const TURNO_ORDEN_VISITA = "General";

interface ParadaVisitaDto { reporteId: string; tareaId: string; orden: number; nombreCalle: string | null; visitado: boolean }
interface OrdenVisitaDto { cuadrillaId: string; turno: string; paradas: ParadaVisitaDto[] }

interface TareaDto {
  id: string; reporteId: string; reporteNumero: number | null; reporteEstado: string; descripcion: string;
  instrucciones: string | null; cuadrillaId: string | null; cuadrillaNombre: string | null; estado: "Libre" | "EnCamino" | "Resuelto";
  idUsuarios: string | null; asignadaEn: string | null; createdAt: string;
}

interface ReporteResumen { id: string; numero?: number | null; nivel?: string | null }
type ReporteConCoords = ReporteResumen & { lat?: number | null; lng?: number | null }

type Parada = { tarea: TareaDto; reporte: ReporteResumen; lat: number | null; lng: number | null };

function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }

function pesoNivel(nivel: string): number { switch (nivel) { case "NoSePuedePasar": return 3; case "Precaucion": return 2; case "SePuedePasar": return 1; default: return 0; } }

function distanciaMetros(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const radio = 6371000; const aRad = (a.lat * Math.PI) / 180; const bRad = (b.lat * Math.PI) / 180;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180; const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aRad) * Math.cos(bRad) * Math.sin(dLng / 2) ** 2;
  return 2 * radio * Math.asin(Math.sqrt(h));
}

function formatoDistancia(m: number): string { return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`; }

function tieneCoords(p: Parada): boolean { return p.lat != null && p.lng != null; }
function distanciaSegura(a: Parada, b: Parada): number { if (!tieneCoords(a) || !tieneCoords(b)) return Number.POSITIVE_INFINITY; return distanciaMetros({ lat: a.lat as number, lng: a.lng as number }, { lat: b.lat as number, lng: b.lng as number }); }

function nivelTexto(nivel: string): string { switch (nivel) { case "SePuedePasar": return "Se puede pasar"; case "Precaucion": return "Precaución"; case "NoSePuedePasar": return "No se puede pasar"; default: return "Sin clasificar"; } }

export default function OrdenVisita() {
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const [reportes, setReportes] = useState<ReporteConCoords[]>([]);
  const [cuadrillaElegida, setCuadrillaElegida] = useState("");
  const [orden, setOrden] = useState<Parada[] | null>(null);
  const [anuncioOrden, setAnuncioOrden] = useState("");
  const [guardandoOrden, setGuardandoOrden] = useState(false);
  const [ordenGuardada, setOrdenGuardada] = useState(false);
  const [errorGuardarOrden, setErrorGuardarOrden] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    fetch("/api/tareas", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).then((l) => { if (activo) setTareas(Array.isArray(l) ? l : []); }).catch(() => {});
    fetch("/api/reportes", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])).then((l) => { if (activo) setReportes(Array.isArray(l) ? l : []); }).catch(() => {});
    return () => { activo = false; };
  }, []);

  const cuadrillasConPendientes = useMemo(() => {
    const porId = new Map<string, string>();
    for (const tarea of tareas) { if (tarea.estado === "Resuelto" || !tarea.cuadrillaId) continue; if (!porId.has(tarea.cuadrillaId)) porId.set(tarea.cuadrillaId, tarea.cuadrillaNombre ?? "Cuadrilla sin nombre"); }
    return [...porId.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [tareas]);

  function elegirCuadrilla(id: string) { setCuadrillaElegida(id); setOrden(null); setAnuncioOrden(""); setOrdenGuardada(false); setErrorGuardarOrden(null); }

  function sugerirOrden() {
    if (!cuadrillaElegida) return; setOrdenGuardada(false); setErrorGuardarOrden(null);
    const porId = new Map<string, ReporteResumen>(); const coordsPorReporte = new Map<string, { lat: number | null; lng: number | null }>();
    for (const r of reportes ?? []) { if (!r?.id) continue; porId.set(r.id, { id: r.id, numero: r.numero, nivel: r.nivel }); coordsPorReporte.set(r.id, { lat: r.lat ?? null, lng: r.lng ?? null }); }
    for (const t of tareas) { if (!t.reporteId) continue; if (!porId.has(t.reporteId)) porId.set(t.reporteId, { id: t.reporteId, numero: t.reporteNumero, nivel: t.reporteEstado }); }

    const paradas: Parada[] = [...tareas].filter((t) => t.cuadrillaId === cuadrillaElegida && t.estado !== "Resuelto").map((t) => { const coords = t.reporteId ? coordsPorReporte.get(t.reporteId) : undefined; return { tarea: t, reporte: porId.get(t.reporteId) ?? { id: t.reporteId, numero: t.reporteNumero, nivel: t.reporteEstado || "SinClasificar" }, lat: coords?.lat ?? null, lng: coords?.lng ?? null }; }).filter((p) => p.reporte.id);

    if (paradas.length === 0) { setOrden([]); setAnuncioOrden("No hay paradas con ubicación para ordenar en esta cuadrilla."); return; }

    const ordenado = [...paradas].sort((a, b) => pesoNivel(b.reporte.nivel ?? "") - pesoNivel(a.reporte.nivel ?? ""));
    const ruta: Parada[] = [ordenado[0]]; const pendientes = ordenado.slice(1); let actual = ruta[0];
    while (pendientes.length > 0) { let indiceCercano = 0; let menor = distanciaSegura(actual, pendientes[0]); for (let i = 1; i < pendientes.length; i++) { const d = distanciaSegura(actual, pendientes[i]); if (d < menor) { menor = d; indiceCercano = i; } } actual = pendientes[indiceCercano]; ruta.push(actual); pendientes.splice(indiceCercano, 1); }
    setOrden(ruta); setAnuncioOrden(`Orden listo: ${ruta.length} paradas.`);
  }

  async function guardarOrden() {
    if (!cuadrillaElegida || !orden || orden.length === 0 || guardandoOrden) return; setGuardandoOrden(true); setErrorGuardarOrden(null);
    try {
      const paradas = orden.map((parada, indice) => ({ reporteId: parada.tarea.reporteId, tareaId: parada.tarea.id, orden: indice + 1, nombreCalle: null, visitado: false }));
      const respuesta = await fetch("/api/tareas/orden-visita", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ cuadrillaId: cuadrillaElegida, turno: TURNO_ORDEN_VISITA, paradas }) });
      if (!respuesta.ok) throw new Error(); const guardada = (await respuesta.json()) as OrdenVisitaDto;
      setOrdenGuardada(true); setAnuncioOrden(`Orden guardado: ${guardada.paradas.length} paradas.`);
    } catch { setOrdenGuardada(false); setErrorGuardarOrden("No se pudo guardar el orden. Intentá nuevamente."); }
    finally { setGuardandoOrden(false); }
  }

  const distanciaTotal = orden ? orden.reduce((total, parada, indice) => { if (indice === 0) return 0; const tramo = distanciaSegura(orden[indice - 1], parada); return Number.isFinite(tramo) ? total + tramo : total; }, 0) : 0;

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Orden de visita</h2>
      <p className="text-xs text-slate-500">Sugiere en qué orden recorrer las paradas pendientes de una cuadrilla. No modifica ninguna tarea.</p>

      <div className="flex flex-wrap items-end gap-2">
        <div className="flex-1">
          <label htmlFor="orden-cuadrilla" className="sr-only">Cuadrilla</label>
          <select id="orden-cuadrilla" value={cuadrillaElegida} onChange={(e) => elegirCuadrilla(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
            <option value="">Elegí una cuadrilla</option>
            {cuadrillasConPendientes.map(([id, nombre]) => (<option key={id} value={id}>{nombre}</option>))}
          </select>
        </div>
        <button type="button" onClick={sugerirOrden} disabled={!cuadrillaElegida} className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60">Sugerir orden</button>
      </div>

      {cuadrillasConPendientes.length === 0 && <p className="text-sm text-slate-500">No hay tareas pendientes asignadas a una cuadrilla.</p>}
      {orden && orden.length === 0 && <p className="text-sm text-slate-500">No hay paradas con ubicación para ordenar en esta cuadrilla.</p>}

      {orden && orden.length > 0 && (
        <>
          <p className="text-xs text-slate-500">Total: {orden.length} {orden.length === 1 ? "parada" : "paradas"}{orden.length > 1 ? ` · ~${formatoDistancia(distanciaTotal)} entre paradas` : ""}</p>
          <ol className="space-y-2">
            {orden.map((parada, indice) => (
              <li key={parada.tarea.id} className="rounded-md border border-slate-100 p-2 text-sm">
                <a href={`/tareas/${parada.tarea.id}`} className="font-medium hover:underline">{numeroReporte(parada.tarea.reporteNumero)} · {nivelTexto(parada.reporte.nivel ?? "Sin clasificar")}</a>
                <span className="block text-xs text-slate-500">{indice > 0 && Number.isFinite(distanciaSegura(orden[indice - 1], parada)) ? `a ${formatoDistancia(distanciaSegura(orden[indice - 1], parada))} de la anterior` : ""}</span>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <button type="button" onClick={guardarOrden} disabled={guardandoOrden} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60">{guardandoOrden ? "Guardando…" : "Guardar orden"}</button>
            <button type="button" onClick={() => { setOrden(null); setOrdenGuardada(false); setErrorGuardarOrden(null); }} className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100">Descartar</button>
          </div>
          {ordenGuardada && <p className="text-xs text-slate-600" role="status">Orden guardado. La cuadrilla ya puede verlo.</p>}
          {errorGuardarOrden && <p className="text-xs text-red-700" role="alert">{errorGuardarOrden}</p>}
        </>
      )}
      <p className="sr-only" role="status" aria-live="polite">{anuncioOrden}</p>
    </div>
  );
}
