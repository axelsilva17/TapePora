"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Volume2, VolumeX } from "lucide-react";

import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { Gota } from "@/components/Gota";
import { ZonaCortadaSugeridaPanel } from "@/components/ZonaCortadaSugeridaPanel";
import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";
import { useTikyVivo } from "@/hooks/useTikyVivo";
import { CLAVE_PRESENTADO, guardarVolumen, leerVolumen, sonar } from "@/lib/sonar";
import { CLAVE_POSICION } from "@/lib/sonar";
import { spring } from "@/lib/spring";

// ---------- tipos ----------
interface MemoriaRecuerdo { titulo: string; contenido: string; tipo: string | null; topicKey?: string | null; actualizado?: string }
interface ResumenSituacion { total: number; criticos: number; ultimaHora: number; texto: string; desde: string; hasta: string; memorias?: MemoriaRecuerdo[] }
interface PrioridadTurno { clave: string; titulo: string; motivo: string; critica: boolean; ruta: string; peso: number; desde: number; motivoRegla: string; motivoIa: string | null }
interface PrioridadesTurnoRespuesta { prioridades: PrioridadTurno[]; memoriaUsada: boolean; memoriaCount: number }
interface ParteTurno { desde: string; hasta: string; total: number; criticos: number; sinClasificar: number; zonasVigentes: number; tareasAbiertas: number; tareasSinAsignar: number; texto: string; generadoPorIa: boolean; titular?: string | null; puntos?: string[]; memorias?: MemoriaRecuerdo[]; turnoNombre?: string | null; ventana?: string | null }
interface ParSimilar { reporteAId: string; reporteBId: string; distanciaMetros: number; motivo: string }

const PESTANAS = [
  { id: "resumen", etiqueta: "Situación" },
  { id: "parte", etiqueta: "Turno" },
  { id: "parecidos", etiqueta: "Parecidos" },
] as const;
type PestanaId = (typeof PESTANAS)[number]["id"];

function saludoPorHora(fecha = new Date()): string { const h = fecha.getHours(); if (h >= 5 && h < 12) return "Buen día"; if (h >= 12 && h < 20) return "Buenas tardes"; return "Buenas noches"; }

// ---------- draggable + posición ----------
interface Posicion { x: number; y: number }

function leerPosicion(): Posicion | null { try { const valor = localStorage.getItem(CLAVE_POSICION); if (!valor) return null; const p = JSON.parse(valor) as Partial<Posicion>; if (typeof p.x === "number" && typeof p.y === "number") return { x: p.x, y: p.y }; } catch { /* ignore */ } return null; }
function guardarPosicion(posicion: Posicion | null) { try { if (posicion) localStorage.setItem(CLAVE_POSICION, JSON.stringify(posicion)); else localStorage.removeItem(CLAVE_POSICION); } catch { /* sin persistencia */ } }
function limitar(v: number, min: number, max: number) { return Math.min(Math.max(v, min), max); }

function formatoDistancia(m: number): string { return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`; }

const PANEL_MIN_WIDTH = 280;
const PANEL_MIN_HEIGHT = 180;

// ---------- Situación ----------
const MAXIMA = 5;

interface TareaFallback { id: string; reporteId: string; reporteNumero: number | null; createdAt: string; estado: string; cuadrillaId: string | null }

function fechaMs(iso?: string): number { const ms = new Date(iso ?? "").getTime(); return Number.isFinite(ms) ? ms : Date.now(); }
function esperaTexto(iso?: string): string { const minutos = Math.max(0, Math.floor((Date.now() - fechaMs(iso)) / 60000)); if (minutos < 60) return `${minutos} min`; const horas = Math.floor(minutos / 60); const resto = minutos % 60; return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`; }
function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }
function nivelTexto(nivel?: string | null): string { switch (nivel) { case "SePuedePasar": return "Se puede pasar"; case "Precaucion": return "Precaución"; case "NoSePuedePasar": return "No se puede pasar"; default: return "Sin clasificar"; } }

// Fallback por reglas cuando el endpoint no responde: no reordena la respuesta server;
// calcula críticos sin tarea + tareas sin cuadrilla + espera, ordena por peso + desde, top 5.
function calcular(reportes: ReporteFallback[], tareas: TareaFallback[]): PrioridadTurno[] {
  const prioridades: PrioridadTurno[] = [];
  for (const reporte of reportes) {
    if (reporte.tareaId) continue; const critica = reporte.nivel === "NoSePuedePasar"; const motivo = `Sin tarea asignada · espera ${esperaTexto(reporte.createdAt)}`;
    prioridades.push({ clave: `reporte-${reporte.id}`, titulo: `${numeroReporte(reporte.numero)} · ${nivelTexto(reporte.nivel)}`, motivo, critica, ruta: `/reportes/${reporte.id}`, peso: critica ? 0 : 2, desde: fechaMs(reporte.createdAt), motivoRegla: motivo, motivoIa: null });
  }
  for (const tarea of tareas) {
    if (tarea.estado === "Resuelto" || tarea.cuadrillaId) continue; const motivo = `Sin cuadrilla · espera ${esperaTexto(tarea.createdAt)}`;
    prioridades.push({ clave: `tarea-${tarea.id}`, titulo: `Tarea de ${numeroReporte(tarea.reporteNumero)}`, motivo, critica: false, ruta: `/tareas/${tarea.id}`, peso: 1, desde: fechaMs(tarea.createdAt), motivoRegla: motivo, motivoIa: null });
  }
  return prioridades.sort((a, b) => a.peso - b.peso || a.desde - b.desde).slice(0, MAXIMA);
}

interface ReporteFallback { id: string; numero?: number | null; createdAt?: string; nivel?: string | null; tareaId?: string | null }

function PrioridadesTurno({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<PrioridadTurno[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [memoriaUsada, setMemoriaUsada] = useState(false);
  const [memoriaCount, setMemoriaCount] = useState(0);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false);

    async function cargarFallback() {
      try {
        const [repRes, tarRes] = await Promise.all([
          fetch("/api/reportes", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])),
          fetch("/api/tareas", { credentials: "include" }).then((r) => (r.ok ? r.json() : [])),
        ]); const reportes = Array.isArray(repRes) ? (repRes as ReporteFallback[]) : []; const tareas = Array.isArray(tarRes) ? (tarRes as TareaFallback[]) : [];
        if (activo) { setItems(calcular(reportes, tareas)); setMemoriaUsada(false); setMemoriaCount(0); setError(false); }
      } catch { if (activo) setError(true); }
    }

    fetch("/api/copiloto/prioridades-turno", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((datos: unknown) => {
        if (!activo) return;
        const respuesta = Array.isArray(datos) ? { prioridades: datos as PrioridadTurno[], memoriaUsada: false, memoriaCount: 0 } : (datos as PrioridadesTurnoRespuesta);
        setItems(Array.isArray(respuesta.prioridades) ? respuesta.prioridades : []); setMemoriaUsada(Boolean(respuesta.memoriaUsada)); setMemoriaCount(Number(respuesta.memoriaCount ?? 0));
      })
      .catch(() => { if (activo) void cargarFallback(); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [visible]);

  if (cargando) return <p className="text-sm text-slate-500" role="status">Cargando prioridades.</p>;
  if (error) return <p className="text-sm text-red-700" role="alert">No se pudieron cargar las prioridades.</p>;
  if (items === null || items.length === 0) return <p className="text-sm text-slate-500">No hay prioridades pendientes por ahora.</p>;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prioridades del turno</h4>
      <ol className="space-y-2">
        {[...items].sort((a, b) => a.peso - b.peso || a.desde - b.desde).slice(0, 5).map((item) => (
          <li key={item.clave} className={`rounded-md border p-2 text-sm ${item.critica ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"}`}>
            <Link href={item.ruta} className="font-medium hover:underline">{item.titulo}</Link>
            <p className="mt-1 text-xs text-slate-600">{item.motivo}</p>
            {item.motivoIa && item.motivoIa !== item.motivoRegla && <p className="mt-1 text-xs italic text-slate-500">{item.motivoRegla}</p>}
          </li>
        ))}
      </ol>
      <p className="text-xs text-slate-400">Orden por reglas; la IA solo redacta motivos.{memoriaUsada ? ` Memoria usada: ${memoriaCount}.` : ""}</p>
    </div>
  );
}

// ---------- Recuerdos ----------
// Chips "Recuerdos de Tiky": memorias que Tiky recuperó (y ahora también aprendió solo).
// Sin memorias no se muestra nada nuevo: el panel queda exactamente como estaba.
function Recuerdos({ memorias }: { memorias?: MemoriaRecuerdo[] }) {
  if (!memorias || memorias.length === 0) return null;
  return (
    <div className="space-y-1" aria-label="Recuerdos de Tiky">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Recuerdos de Tiky</p>
      <ul className="space-y-1">
        {memorias.map((memoria, i) => (
          <li key={`${memoria.topicKey ?? memoria.titulo}-${i}`} className="rounded-md border border-emerald-200 bg-emerald-50 p-2">
            <p className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              <span>{memoria.tipo ?? "aprendizaje"}</span>
              {memoria.actualizado ? <span className="font-normal normal-case text-emerald-600">· hace {esperaTexto(memoria.actualizado)}</span> : null}
            </p>
            <p className="mt-0.5 text-xs font-medium text-emerald-900">{memoria.titulo}</p>
            <p className="mt-0.5 text-xs text-emerald-800">{memoria.contenido}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The situation refreshes every minute while the panel is open: the backend caches it by
// signature, so a tick with no real change is cheap and returns the same text. `forzar=true`
// (the button) bypasses that cache; Tiky's role, prompts and features stay unchanged.
const INTERVALO_SITUACION_MS = 60_000;
const URL_SITUACION = "/api/copiloto/resumen?minutos=60";

function Situacion({ visible }: { visible: boolean }) {
  const [resumen, setResumen] = useState<ResumenSituacion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const enVueloRef = useRef(false);
  const resumenRef = useRef<ResumenSituacion | null>(null);

  const cargar = useCallback(async (forzar: boolean): Promise<void> => {
    if (enVueloRef.current) return; // a manual refresh never stacks on top of a running one
    enVueloRef.current = true;
    try {
      const respuesta = await fetch(forzar ? `${URL_SITUACION}&forzar=true` : URL_SITUACION, { credentials: "include" });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      const datos = (await respuesta.json()) as ResumenSituacion;
      resumenRef.current = datos; setResumen(datos); setError(false);
    } catch {
      // A failed tick keeps the situation already on screen; only an empty panel shows the error.
      if (resumenRef.current === null) setError(true);
    } finally { enVueloRef.current = false; }
  }, []);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false);
    void cargar(false).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [visible, cargar]);

  useRefrescoEnVivo(() => (visible ? cargar(false) : undefined), INTERVALO_SITUACION_MS);

  async function actualizarSituacion() {
    setActualizando(true);
    try { await cargar(true); } finally { setActualizando(false); }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">{saludoPorHora()}. Soy Tiky, tu copiloto operativo.</p>
        <button type="button" onClick={() => void actualizarSituacion()} disabled={actualizando || cargando} aria-busy={actualizando} className="rounded-md border border-slate-300 px-2 py-1 text-xs whitespace-nowrap hover:bg-slate-100 disabled:opacity-60">{actualizando ? "Actualizando…" : "Actualizar situación"}</button>
      </div>
      {cargando ? <p className="text-sm text-slate-500">Cargando…</p> : error ? <p className="text-sm text-red-700">No se pudo cargar la situación.</p> : resumen ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.total}</p><p className="text-xs text-slate-500">reportes</p></div>
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.criticos}</p><p className="text-xs text-slate-500">críticos</p></div>
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.ultimaHora}</p><p className="text-xs text-slate-500">última hora</p></div>
          </div>
          {resumen.texto && <p className="text-sm text-slate-600">{resumen.texto}</p>}
          <Recuerdos memorias={resumen.memorias} />
        </div>
      ) : null}
      <PrioridadesTurno visible={visible} />
      <ZonaCortadaSugeridaPanel visible={visible} />
    </div>
  );
}

// ---------- Parte de turno ----------
// en la PRIMERA apertura del turno se muestra SÓLO el relevo (parte del turno
// anterior); al salir y volver aparece SÓLO el parte normal. Sin timers ni botones.
const CLAVE_RELEVO_VISTO = "tp-relevo-visto";

function ParteDeTurno({ p }: { p: ParteTurno }) {
  if (p.titular && (p.puntos?.length ?? 0) > 0) {
    return (
      <div className="rounded-md border border-slate-200 bg-white p-3 shadow-sm">
        <h5 className="text-sm font-semibold text-slate-800">{p.titular}</h5>
        <ul className="mt-2 space-y-1">
          {(p.puntos ?? []).map((punto) => (
            <li key={punto} className="flex gap-2 text-sm leading-relaxed text-slate-700">
              <span aria-hidden="true" className="text-emerald-600">•</span>
              <span>{punto}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return <pre className="whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm leading-relaxed">{p.texto}</pre>;
}

function EstadisticasParte({ p }: { p: ParteTurno }) {
  const stats: [string, number][] = [["Reportes", p.total], ["Críticos", p.criticos], ["Sin clasificar", p.sinClasificar], ["Zonas vigentes", p.zonasVigentes], ["Tareas abiertas", p.tareasAbiertas], ["Tareas sin asignar", p.tareasSinAsignar]];
  return (
    <div className="grid grid-cols-2 gap-2">{stats.map(([label, valor]) => (<div key={label} className="rounded-md border border-slate-100 p-2 text-xs"><p className="font-semibold">{valor}</p><p className="text-slate-500">{label}</p></div>))}</div>
  );
}

function ParteTurnoView({ visible }: { visible: boolean }) {
  const [parte, setParte] = useState<ParteTurno | null>(null);
  const [relevo, setRelevo] = useState<ParteTurno | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false); setParte(null); setRelevo(null);
    (async () => {
      try {
        const respuesta = await fetch("/api/copiloto/parte-turno?horas=8", { credentials: "include" });
        if (!respuesta.ok) throw new Error();
        const d = (await respuesta.json()) as ParteTurno;
        if (!activo) return;
        setParte(d);

        // primera apertura del turno (marca distinta al inicio de mi turno) → sólo el relevo
        const inicio = d.desde ?? null;
        if (!d.turnoNombre || !inicio || localStorage.getItem(CLAVE_RELEVO_VISTO) === inicio) return;
        try {
          const rel = await fetch("/api/copiloto/parte-turno-anterior", { credentials: "include" });
          if (!activo) return;
          if (rel.ok) {
            const anterior = (await rel.json()) as ParteTurno;
            if (activo) { setRelevo(anterior); localStorage.setItem(CLAVE_RELEVO_VISTO, inicio); }
          } else if (rel.status === 404) {
            localStorage.setItem(CLAVE_RELEVO_VISTO, inicio); // sin turno anterior: definitivo
          }
          // otro fallo (red/500): sin marca → el próximo acceso reintenta
        } catch { /* sin relevo: queda el parte normal */ }
      } catch {
        if (activo) setError(true);
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => { activo = false; };
  }, [visible]);

  if (cargando) return <p className="text-sm text-slate-500" role="status">Generando parte de turno…</p>;
  if (error) return <p className="text-sm text-red-700" role="alert">No se pudo cargar el parte de turno.</p>;
  if (!parte) return null;

  // primera apertura del turno: sólo el relevo, con la info del turno anterior
  if (relevo) {
    return (
      <div className="space-y-3">
        <section className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold">Parte turno anterior · Turno {relevo.turnoNombre ?? "anterior"}</h4>
            {relevo.ventana && <span className="text-xs text-slate-500">{relevo.ventana}</span>}
            <span className="rounded-full bg-white px-2 py-0.5 text-xs">{relevo.generadoPorIa ? "IA" : "Reglas"}</span>
          </div>
          <p className="text-xs text-slate-500">Lo que pasó antes de que entraras. Cambiá de pestaña y volvé para ver el parte de tu turno.</p>
          <ParteDeTurno p={relevo} />
        </section>
        <EstadisticasParte p={relevo} />
        <Recuerdos memorias={relevo.memorias} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h4 className="text-sm font-semibold">Parte de turno{parte.turnoNombre ? ` · Turno ${parte.turnoNombre}` : ""}{parte.ventana ? ` (${parte.ventana})` : ""}</h4>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{parte.generadoPorIa ? "IA" : "Reglas"}</span>
      </div>
      <ParteDeTurno p={parte} />
      <EstadisticasParte p={parte} />
      <Recuerdos memorias={parte.memorias} />
    </div>
  );
}

// ---------- Parecidos ----------
// Casi-duplicados: reportes que podrían ser el mismo hecho aunque no caigan
// en la regla de 50 m / 2 h. La IA solo PROPONE pares; el operador decide.

const MENSAJE_ERROR = "No pudimos buscar parecidos. Probá de nuevo en un rato.";

function clavePar(par: ParSimilar): string { return `${par.reporteAId}|${par.reporteBId}`; }

function ParesSimilares({ visible }: { visible: boolean }) {
  const [pares, setPares] = useState<ParSimilar[] | null>(null);
  const [descartados, setDescartados] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const solicitudRef = useRef(0);
  const yaPedidoRef = useRef(false);

  async function buscar() {
    if (cargando) return; const solicitud = solicitudRef.current + 1; solicitudRef.current = solicitud; setCargando(true); setError(false); setDescartados([]);
    try {
      const respuesta = await fetch("/api/copiloto/pares-similares?metros=300&horas=6", { credentials: "include" });
      if (!respuesta.ok) throw new Error(); const datos = (await respuesta.json()) as unknown; if (solicitudRef.current !== solicitud) return;
      setPares(Array.isArray(datos) ? (datos as ParSimilar[]) : []);
    } catch { if (solicitudRef.current === solicitud) { setPares(null); setError(true); } }
    finally { if (solicitudRef.current === solicitud) setCargando(false); }
  }

  useEffect(() => { if (!visible || yaPedidoRef.current) return; yaPedidoRef.current = true; void buscar(); }, [visible]);

  function descartar(par: ParSimilar) { setDescartados((actual) => (actual.includes(clavePar(par)) ? actual : [...actual, clavePar(par)])); }

  const visibles = pares ? pares.filter((par) => !descartados.includes(clavePar(par))) : [];
  const anuncio = error ? MENSAJE_ERROR : pares === null ? "" : visibles.length === 0 ? "No encontramos parecidos." : `${visibles.length} ${visibles.length === 1 ? "par" : "pares"} para revisar.`;

  if (!visible) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">La IA propone; vos decidís.</p>
      <p className="text-xs text-slate-500">Casi-duplicados fuera de la regla original de <strong>50 m / 2 h</strong>; esto son sugerencias de IA, no duplicados automáticos.</p>

      {cargando ? <p className="text-xs text-slate-500" role="status" aria-live="polite">Buscando parecidos.</p> : null}

      {!cargando && error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-2 text-sm">
          <p className="text-red-700">{MENSAJE_ERROR}</p>
          <button type="button" onClick={() => void buscar()} className="mt-2 rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">Reintentar</button>
        </div>
      ) : null}

      {!cargando && !error && pares !== null && pares.length === 0 ? <p className="text-sm text-slate-500">No encontramos parecidos fuera de los duplicados que ya detectamos.</p> : null}
      {!cargando && !error && pares !== null && pares.length > 0 && visibles.length === 0 ? <p className="text-sm text-slate-500">No quedan pares por revisar en esta búsqueda.</p> : null}

      {!cargando && !error && visibles.length > 0 ? (
        <ul className="space-y-2" aria-label="Pares de reportes parecidos">
          {visibles.map((par) => (
            <li key={clavePar(par)} className="rounded-md border border-slate-200 p-2 text-sm">
              <p className="font-medium">{par.motivo}</p>
              <p className="mt-1 text-xs text-slate-500">a {Math.round(par.distanciaMetros)} m</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href={`/reportes/${par.reporteAId}`} aria-label="Ver reporte A" className="rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100">Ver reporte</Link>
                <Link href={`/reportes/${par.reporteBId}`} aria-label="Ver reporte B" className="rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100">Ver reporte</Link>
                <button type="button" onClick={() => descartar(par)} className="rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100">Descartar</button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <span className="sr-only" role="status" aria-live="polite">{anuncio}</span>
    </div>
  );
}
// ---------- Panel ----------
export function CopilotoOperativo() {
  const { usuario } = useAutenticacion();
  const [abierto, setAbierto] = useState(false);
  const [pestana, setPestana] = useState<PestanaId>("resumen");
  const [volumen, setVolumenState] = useState(0.6);
  const volumenRef = useRef(0.6);

  // draggable + posición
  const rootRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const posicionRef = useRef<Posicion | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number; moved: boolean; lastX: number; lastY: number } | null>(null);
  const dragMovedRef = useRef(false);
  // GotaSpring (spring líquido sobre --rot/--sx/--sy/--mx/--my)
  const gotaSpringRef = useRef<{ tilt: { p: number; v: number }; str: { p: number; v: number }; vx: number; vy: number; raf: number }>({ tilt: { p: 0, v: 0 }, str: { p: 0, v: 0 }, vx: 0, vy: 0, raf: 0 });
  // Tiky vivo: saltos, saludos, ojos que siguen al mouse y festejos (no mientras lo arrastran)
  const { frase: fraseTiky, gesto: gestoTiky } = useTikyVivo(botonRef, () => Boolean(dragRef.current) || Boolean(gotaSpringRef.current.raf));
  // panel drag + tamaño + PanelPos
  const [panelPos, setPanelPos] = useState<Posicion | null>(null); const panelPosRef = useRef<Posicion | null>(null);
  const [tamano, setTamano] = useState<{ w: number; h: number } | null>(null); const tamanoRef = useRef<{ w: number; h: number } | null>(null);
  const panelDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeDragRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);
  // onVolume* + cambiarVolumen + volumenAntesMute + ajustandoVolumen
  const volumeDragRef = useRef<{ startX: number; origVol: number; moved: boolean } | null>(null);
  const volumenAntesMuteRef = useRef(0.6);
  const volumeAnimTimerRef = useRef(0);
  const [ajustandoVolumen, setAjustandoVolumen] = useState(false);

  function clampPosicion(p: Posicion): Posicion { const el = rootRef.current; const margen = 8; const w = el?.offsetWidth ?? 120; const h = el?.offsetHeight ?? 44; return { x: limitar(p.x, margen, Math.max(margen, window.innerWidth - w - margen)), y: limitar(p.y, margen, Math.max(margen, window.innerHeight - h - margen)) }; }
  function actualPosicion(): Posicion { if (posicionRef.current) return posicionRef.current; const el = rootRef.current; return clampPosicion({ x: window.innerWidth - (el?.offsetWidth ?? 120) - 16, y: window.innerHeight - (el?.offsetHeight ?? 44) - 16 }); }
  function moverPosicion(p: Posicion) { const clamped = clampPosicion(p); posicionRef.current = clamped; setPosicion(clamped); }

  function onPointerDown(evento: PointerEvent<HTMLButtonElement>) { if (abierto || evento.button !== 0) return; evento.preventDefault(); const base = actualPosicion(); dragRef.current = { startX: evento.clientX, startY: evento.clientY, baseX: base.x, baseY: base.y, moved: false, lastX: evento.clientX, lastY: evento.clientY }; dragMovedRef.current = false; gotaSpringRef.current.vx = 0; gotaSpringRef.current.vy = 0; iniciarGotaSpring(); evento.currentTarget.setPointerCapture(evento.pointerId); }
  function onPointerMove(evento: PointerEvent<HTMLButtonElement>) { const d = dragRef.current; if (!d) return; const dx = evento.clientX - d.startX; const dy = evento.clientY - d.startY; if (Math.hypot(dx, dy) > 4) { d.moved = true; dragMovedRef.current = true; } moverPosicion({ x: d.baseX + dx, y: d.baseY + dy }); gotaSpringRef.current.vx = evento.clientX - d.lastX; gotaSpringRef.current.vy = evento.clientY - d.lastY; d.lastX = evento.clientX; d.lastY = evento.clientY; iniciarGotaSpring(); }
  function onPointerUp() { const d = dragRef.current; if (!d) return; dragRef.current = null; if (d.moved) guardarPosicion(posicionRef.current); }

  function iniciarGotaSpring() { if (!gotaSpringRef.current.raf) gotaSpringRef.current.raf = window.requestAnimationFrame(gotaSpringFrame); }
  function gotaSpringFrame() {
    const s = gotaSpringRef.current; const boton = botonRef.current;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (boton && !reduce) {
      const speed = Math.hypot(s.vx, s.vy); const drag = dragRef.current;
      spring(s.tilt, drag ? limitar(-s.vx * 0.8, -20, 20) : 0); spring(s.str, drag ? Math.min(speed * 0.012, 0.2) : 0, 0.2, 0.7);
      boton.style.setProperty("--rot", `${s.tilt.p}deg`); boton.style.setProperty("--sy", String(1 + s.str.p)); boton.style.setProperty("--sx", String(1 - s.str.p * 0.6)); boton.style.setProperty("--mx", `${limitar(s.vx * 0.4, -2.5, 2.5)}`); boton.style.setProperty("--my", `${limitar(s.vy * 0.4, -2.5, 2.5)}`);
    }
    s.vx *= 0.8; s.vy *= 0.8;
    const activo = dragRef.current || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01 || Math.abs(s.tilt.v) > 0.001 || Math.abs(s.str.v) > 0.001;
    s.raf = activo ? window.requestAnimationFrame(gotaSpringFrame) : 0;
  }

  // ---------- panel drag + tamaño + PanelPos ----------
  function posicionarPanelJuntoABoton() { const panel = panelRef.current; const boton = botonRef.current; if (!panel || !boton || panelDragRef.current) return; const margen = 8; const gap = 10; const botonRect = boton.getBoundingClientRect(); const panelW = panel.offsetWidth || 420; const panelH = panel.offsetHeight || 420; const izquierda = limitar(botonRect.left + botonRect.width - panelW, margen, Math.max(margen, window.innerWidth - panelW - margen)); const arriba = limitar(botonRect.top - panelH - gap, margen, Math.max(margen, window.innerHeight - panelH - margen)); const pos = { x: izquierda, y: arriba }; setPanelPos(pos); panelPosRef.current = pos; }
  function ajustarPanel() { const panel = panelRef.current; if (!panel || resizeDragRef.current || panelDragRef.current) return; const margen = 8; const rect = panel.getBoundingClientRect(); const left = limitar(rect.left, margen, Math.max(margen, window.innerWidth - rect.width - margen)); const top = limitar(rect.top, margen, Math.max(margen, window.innerHeight - rect.height - margen)); setPanelPos((actual) => (actual && Math.abs(actual.x - left) < 1 && Math.abs(actual.y - top) < 1 ? actual : { x: left, y: top })); panelPosRef.current = { x: left, y: top }; }

  function onPanelPointerDown(evento: PointerEvent<HTMLElement>) { if (evento.button !== 0) return; if ((evento.target as HTMLElement).closest("button")) return; const panel = panelRef.current; if (!panel) return; const rect = panel.getBoundingClientRect(); panelDragRef.current = { startX: evento.clientX, startY: evento.clientY, origX: rect.left, origY: rect.top }; evento.currentTarget.setPointerCapture(evento.pointerId); }
  function onPanelPointerMove(evento: PointerEvent<HTMLElement>) { const drag = panelDragRef.current; const panel = panelRef.current; if (!drag || !panel) return; const margen = 8; const rect = panel.getBoundingClientRect(); const pos = { x: limitar(drag.origX + evento.clientX - drag.startX, margen, window.innerWidth - rect.width - margen), y: limitar(drag.origY + evento.clientY - drag.startY, margen, window.innerHeight - rect.height - margen) }; setPanelPos(pos); panelPosRef.current = pos; }
  function onPanelPointerUp(evento: PointerEvent<HTMLElement>) { if (!panelDragRef.current) return; panelDragRef.current = null; evento.currentTarget.releasePointerCapture(evento.pointerId); }

  function onResizePointerDown(evento: PointerEvent<HTMLButtonElement>) { evento.preventDefault(); evento.stopPropagation(); const panel = panelRef.current; if (!panel) return; const rect = panel.getBoundingClientRect(); resizeDragRef.current = { startX: evento.clientX, startY: evento.clientY, origW: rect.width, origH: rect.height }; evento.currentTarget.setPointerCapture(evento.pointerId); }
  function onResizePointerMove(evento: PointerEvent<HTMLButtonElement>) { const resize = resizeDragRef.current; if (!resize) return; const maxW = window.innerWidth - 16; const maxH = window.innerHeight - 16; const nuevo = { w: limitar(resize.origW + evento.clientX - resize.startX, PANEL_MIN_WIDTH, maxW), h: limitar(resize.origH + evento.clientY - resize.startY, PANEL_MIN_HEIGHT, maxH) }; setTamano(nuevo); tamanoRef.current = nuevo; }
  function onResizePointerUp(evento: PointerEvent<HTMLButtonElement>) { if (!resizeDragRef.current) return; resizeDragRef.current = null; evento.currentTarget.releasePointerCapture(evento.pointerId); ajustarPanel(); }
  function onResizeKeyDown(evento: KeyboardEvent<HTMLButtonElement>) { const paso = evento.shiftKey ? 32 : 8; let dw = 0; let dh = 0; if (evento.key === "ArrowLeft") dw = -paso; else if (evento.key === "ArrowRight") dw = paso; else if (evento.key === "ArrowUp") dh = -paso; else if (evento.key === "ArrowDown") dh = paso; else return; evento.preventDefault(); evento.stopPropagation(); const panel = panelRef.current; const rect = panel?.getBoundingClientRect(); const baseW = tamano?.w ?? rect?.width ?? PANEL_MIN_WIDTH; const baseH = tamano?.h ?? rect?.height ?? PANEL_MIN_HEIGHT; const nuevo = { w: limitar(baseW + dw, PANEL_MIN_WIDTH, window.innerWidth - 16), h: limitar(baseH + dh, PANEL_MIN_HEIGHT, window.innerHeight - 16) }; setTamano(nuevo); tamanoRef.current = nuevo; }

  function cambiarVolumen(valor: number) { const next = limitar(valor, 0, 1); volumenRef.current = next; setVolumenState(next); guardarVolumen(next); if (next > 0) volumenAntesMuteRef.current = next; setAjustandoVolumen(false); if (volumeAnimTimerRef.current) window.clearTimeout(volumeAnimTimerRef.current); window.requestAnimationFrame(() => setAjustandoVolumen(true)); volumeAnimTimerRef.current = window.setTimeout(() => setAjustandoVolumen(false), 280); }
  function setVolumen(valor: number) { cambiarVolumen(valor); }

  function onVolumePointerDown(evento: PointerEvent<HTMLButtonElement>) { evento.preventDefault(); evento.stopPropagation(); evento.currentTarget.setPointerCapture(evento.pointerId); volumeDragRef.current = { startX: evento.clientX, origVol: volumenRef.current, moved: false }; }
  function onVolumePointerMove(evento: PointerEvent<HTMLButtonElement>) { const drag = volumeDragRef.current; if (!drag) return; const dx = evento.clientX - drag.startX; if (Math.abs(dx) > 2) drag.moved = true; cambiarVolumen(drag.origVol + dx / 120); }
  function onVolumePointerUp(evento: PointerEvent<HTMLButtonElement>) { const drag = volumeDragRef.current; if (!drag) return; volumeDragRef.current = null; evento.currentTarget.releasePointerCapture(evento.pointerId); if (!drag.moved) cambiarVolumen(volumenRef.current === 0 ? (volumenAntesMuteRef.current || 0.6) : 0); }
  function onVolumeKeyDown(evento: KeyboardEvent<HTMLButtonElement>) { if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); cambiarVolumen(volumenRef.current === 0 ? (volumenAntesMuteRef.current || 0.6) : 0); } else if (evento.key === "ArrowRight" || evento.key === "ArrowUp") { evento.preventDefault(); cambiarVolumen(volumenRef.current + 0.05); } else if (evento.key === "ArrowLeft" || evento.key === "ArrowDown") { evento.preventDefault(); cambiarVolumen(volumenRef.current - 0.05); } }

  useEffect(() => { const v = leerVolumen(); setVolumenState(v); volumenRef.current = v; const p = leerPosicion(); if (p) { const clamped = clampPosicion(p); setPosicion(clamped); posicionRef.current = clamped; } }, []);

  // GotaSpring: montaje + __copilotoGotaSpring + reduced-motion en el frame
  useEffect(() => { const w = window as unknown as { __copilotoGotaSpring?: () => void }; w.__copilotoGotaSpring = iniciarGotaSpring; return () => { window.cancelAnimationFrame(gotaSpringRef.current.raf); gotaSpringRef.current.raf = 0; }; }, []);

  useEffect(() => { if (!abierto || panelPos) return; const id = window.requestAnimationFrame(() => posicionarPanelJuntoABoton()); return () => window.cancelAnimationFrame(id); }, [abierto, panelPos]);

  // Foco + Escape cuando abierto
  useEffect(() => { if (!abierto) return; panelRef.current?.focus(); function onEscape(event: globalThis.KeyboardEvent) { if (event.key === "Escape") { setAbierto(false); botonRef.current?.focus(); } } window.addEventListener("keydown", onEscape); return () => window.removeEventListener("keydown", onEscape); }, [abierto]);

  // Mirada de reojo: cada 8-15 s mira a un costado y vuelve. Sin rAF, dos timeouts.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vivo = true; let espera = 0; let gesto = 0;
    function programar() { if (!vivo) return; espera = window.setTimeout(() => { if (!vivo) return; const elemento = botonRef.current; if (!elemento) { programar(); return; } if (dragRef.current) { programar(); return; } const lado = Math.random() < 0.5 ? -1 : 1; elemento.style.setProperty("--reojo-x", `${(lado * (2.2 + Math.random() * 0.9)).toFixed(2)}px`); elemento.classList.add("copiloto-reojo"); gesto = window.setTimeout(() => { if (!vivo) return; elemento.classList.remove("copiloto-reojo"); programar(); }, 1300); }, 8000 + Math.random() * 7000); }
    programar();
    return () => { vivo = false; window.clearTimeout(espera); window.clearTimeout(gesto); botonRef.current?.classList.remove("copiloto-reojo"); };
  }, [usuario?.id]);
  // CLAVE_PRESENTADO: saludo/sonido inicial una vez por usuario en este dispositivo
  useEffect(() => {
    if (!usuario?.id) return; try { if (localStorage.getItem(CLAVE_PRESENTADO) !== usuario.id) { localStorage.setItem(CLAVE_PRESENTADO, usuario.id); sonar("reposo", volumenRef.current); } } catch { /* sin persistencia */ }
  }, [usuario?.id]);

  useEffect(() => { if (!abierto) return; sonar("reposo", volumenRef.current); }, [abierto]);

  if (!usuario || (usuario.rol !== "OperadorCoe" && usuario.rol !== "Administrador")) return null;

  return (
    <div ref={rootRef} className="raiz print:hidden" style={posicion ? { left: posicion.x, top: posicion.y, right: "auto", bottom: "auto", insetInlineEnd: "auto", insetBlockEnd: "auto" } : undefined}>
      <>
        <button
          ref={botonRef}
          type="button"
          onClick={() => { if (dragMovedRef.current) { dragMovedRef.current = false; return; } gestoTiky("tiky-salto", 700); setAbierto((valor) => !valor); }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-label="Tiky"
          aria-expanded={abierto}
          aria-controls="panel-tiky"
          className="flotante"
        >
          {/* capa propia para los saltos: así no pisa el flotar de la gota ni el resorte del arrastre */}
          <span className="tikyVivo"><Gota estado="reposo" className="gota" /></span>
          {fraseTiky && <span className="tikyGlobo" aria-hidden="true">{fraseTiky}</span>}
        </button>
      {abierto && (
        <div id="panel-tiky" ref={panelRef} className="panel" role="dialog" aria-modal="false" aria-label="Tiky, asistente del COE" tabIndex={-1} style={{ ...(panelPos ? { left: panelPos.x, top: panelPos.y, right: "auto", bottom: "auto", insetInlineEnd: "auto", insetBlockEnd: "auto" } : {}), ...(tamano ? { width: tamano.w, height: tamano.h } : {}) }}>
          <header className="encabezado" onPointerDown={onPanelPointerDown} onPointerMove={onPanelPointerMove} onPointerUp={onPanelPointerUp} onPointerCancel={onPanelPointerUp}>
            <div className="titulo"><Gota estado="reposo" className="gotaMini" /><div><strong>Tiky</strong><p>Sugiere; el COE confirma.</p></div></div>
            <p className="saludo">{saludoPorHora()}</p>
            <div className="controlesEncabezado">
              <div className="volumen-vertical" style={{ "--volumen-porcentaje": `${Math.round(volumen * 100)}%` } as React.CSSProperties}>
                <button
                  type="button"
                  aria-label={volumen === 0 ? `Activar sonido (${Math.round((volumenAntesMuteRef.current || 0.6) * 100)}%)` : `Sonido ${Math.round(volumen * 100)}%`}
                  aria-pressed={volumen === 0}
                  title="Clic: silenciar/activar. Arrástrá arriba/abajo para ajustar volumen."
                  onPointerDown={onVolumePointerDown}
                  onPointerMove={onVolumePointerMove}
                  onPointerUp={onVolumePointerUp}
                  onPointerCancel={onVolumePointerUp}
                  onKeyDown={onVolumeKeyDown}
                  className={`sonidoBoton ${ajustandoVolumen ? "sonidoAjuste" : ""}`}
                  style={{ "--volumen-porcentaje": `${Math.round(volumen * 100)}%` } as React.CSSProperties}
                >{volumen === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
              </div>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="iconoBoton">×</button>
            </div>
          </header>
          <div className="pestanas" role="tablist">
            {PESTANAS.map((p) => (<button key={p.id} type="button" role="tab" aria-selected={pestana === p.id} onClick={() => setPestana(p.id)} className={pestana === p.id ? "pestana pestanaActiva" : "pestana"}>{p.etiqueta}</button>))}
          </div>
          <div className="contenido" role="tabpanel">
            {pestana === "resumen" && <Situacion visible={pestana === "resumen"} />}
            {pestana === "parte" && <ParteTurnoView visible={pestana === "parte"} />}
            {pestana === "parecidos" && <ParesSimilares visible={pestana === "parecidos"} />}
          </div>
          <button type="button" aria-label="Redimensionar panel" title="Redimensionar" className="resizeHandle" onPointerDown={onResizePointerDown} onPointerMove={onResizePointerMove} onPointerUp={onResizePointerUp} onPointerCancel={onResizePointerUp} onKeyDown={onResizeKeyDown} />
        </div>
      )}
      </>
    </div>
  );
}
