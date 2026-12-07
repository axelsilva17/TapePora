"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { Gota } from "@/components/Gota";
import { CLAVE_PRESENTADO, guardarVolumen, leerVolumen, sonar } from "@/lib/sonar";

// ---------- tipos ----------
interface ResumenSituacion { total: number; criticos: number; ultimaHora: number; texto: string; desde: string; hasta: string }
interface PrioridadTurno { clave: string; titulo: string; motivo: string; critica: boolean; ruta: string; peso: number; desde: number; motivoRegla: string; motivoIa: string | null }
interface PrioridadesTurnoRespuesta { prioridades: PrioridadTurno[]; memoriaUsada: boolean; memoriaCount: number }
interface ParteTurno { desde: string; hasta: string; total: number; criticos: number; sinClasificar: number; zonasVigentes: number; tareasAbiertas: number; tareasSinAsignar: number; texto: string; generadoPorIa: boolean }
interface ParSimilar { reporteAId: string; reporteBId: string; distanciaMetros: number; motivo: string }

const PESTANAS = [
  { id: "resumen", etiqueta: "Situación" },
  { id: "parte", etiqueta: "Turno" },
  { id: "parecidos", etiqueta: "Parecidos" },
] as const;
type PestanaId = (typeof PESTANAS)[number]["id"];

function saludoPorHora(fecha = new Date()): string { const h = fecha.getHours(); if (h >= 5 && h < 12) return "Buen día"; if (h >= 12 && h < 20) return "Buenas tardes"; return "Buenas noches"; }

function formatoDistancia(m: number): string { return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`; }

// ---------- Situación ----------
function PrioridadesTurno({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<PrioridadTurno[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [memoriaUsada, setMemoriaUsada] = useState(false);
  const [memoriaCount, setMemoriaCount] = useState(0);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false);
    fetch("/api/copiloto/prioridades-turno", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((datos: unknown) => {
        if (!activo) return;
        const respuesta = Array.isArray(datos) ? { prioridades: datos as PrioridadTurno[], memoriaUsada: false, memoriaCount: 0 } : (datos as PrioridadesTurnoRespuesta);
        setItems(Array.isArray(respuesta.prioridades) ? respuesta.prioridades : []); setMemoriaUsada(Boolean(respuesta.memoriaUsada)); setMemoriaCount(Number(respuesta.memoriaCount ?? 0));
      })
      .catch(() => { if (activo) { setItems(null); setError(true); } })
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

function Situacion({ visible }: { visible: boolean }) {
  const [resumen, setResumen] = useState<ResumenSituacion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false);
    fetch("/api/copiloto/resumen?minutos=60", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then((d: ResumenSituacion) => { if (activo) setResumen(d); })
      .catch(() => { if (activo) setError(true); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [visible]);

  return (
    <div className="space-y-3">
      <p className="text-sm">{saludoPorHora()}. Soy Tiky, tu copiloto operativo.</p>
      {cargando ? <p className="text-sm text-slate-500">Cargando…</p> : error ? <p className="text-sm text-red-700">No se pudo cargar la situación.</p> : resumen ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.total}</p><p className="text-xs text-slate-500">reportes</p></div>
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.criticos}</p><p className="text-xs text-slate-500">críticos</p></div>
            <div className="rounded-md bg-slate-50 p-2"><p className="text-lg font-semibold">{resumen.ultimaHora}</p><p className="text-xs text-slate-500">última hora</p></div>
          </div>
          {resumen.texto && <p className="text-sm text-slate-600">{resumen.texto}</p>}
        </div>
      ) : null}
      <PrioridadesTurno visible={visible} />
    </div>
  );
}

// ---------- Parte de turno ----------
function ParteTurnoView({ visible }: { visible: boolean }) {
  const [parte, setParte] = useState<ParteTurno | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) return; let activo = true; setCargando(true); setError(false);
    fetch("/api/copiloto/parte-turno?horas=8", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then((d: ParteTurno) => { if (activo) setParte(d); })
      .catch(() => { if (activo) setError(true); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [visible]);

  if (cargando) return <p className="text-sm text-slate-500" role="status">Generando parte de turno…</p>;
  if (error) return <p className="text-sm text-red-700" role="alert">No se pudo cargar el parte de turno.</p>;
  if (!parte) return null;

  const stats: [string, number][] = [["Reportes", parte.total], ["Críticos", parte.criticos], ["Sin clasificar", parte.sinClasificar], ["Zonas vigentes", parte.zonasVigentes], ["Tareas abiertas", parte.tareasAbiertas], ["Tareas sin asignar", parte.tareasSinAsignar]];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2"><h4 className="text-sm font-semibold">Parte de turno</h4><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{parte.generadoPorIa ? "IA" : "Reglas"}</span></div>
      <pre className="whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm leading-relaxed">{parte.texto}</pre>
      <div className="grid grid-cols-2 gap-2">{stats.map(([label, valor]) => (<div key={label} className="rounded-md border border-slate-100 p-2 text-xs"><p className="font-semibold">{valor}</p><p className="text-slate-500">{label}</p></div>))}</div>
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

  function setVolumen(valor: number) { const v = Math.min(Math.max(valor, 0), 1); setVolumenState(v); volumenRef.current = v; guardarVolumen(v); }

  useEffect(() => { const v = leerVolumen(); setVolumenState(v); volumenRef.current = v; }, []);

  // CLAVE_PRESENTADO: saludo/sonido inicial una vez por usuario en este dispositivo
  useEffect(() => {
    if (!usuario?.id) return; try { if (localStorage.getItem(CLAVE_PRESENTADO) !== usuario.id) { localStorage.setItem(CLAVE_PRESENTADO, usuario.id); sonar("reposo", volumenRef.current); } } catch { /* sin persistencia */ }
  }, [usuario?.id]);

  useEffect(() => { if (!abierto) return; sonar("reposo", volumenRef.current); }, [abierto]);

  if (!usuario || (usuario.rol !== "OperadorCoe" && usuario.rol !== "Administrador")) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[1100] print:hidden">
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} aria-label="Tiky" className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2">
          <Gota estado="reposo" /> Tiky
        </button>
      ) : (
        <div className="flex w-[min(92vw,420px)] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
            <div><p className="text-sm font-semibold">Tiky · Copiloto</p><p className="text-xs text-slate-500">{saludoPorHora()}</p></div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setVolumen(volumen === 0 ? 0.6 : 0)} aria-label={volumen === 0 ? "Activar sonido" : "Silenciar"} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">{volumen === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
                <input type="range" min={0} max={1} step={0.05} value={volumen} onChange={(e) => setVolumen(Number(e.target.value))} aria-label="Volumen" className="w-20" />
              </div>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100">×</button>
            </div>
          </header>
          <div className="flex border-b border-slate-100" role="tablist">
            {PESTANAS.map((p) => (<button key={p.id} type="button" role="tab" aria-selected={pestana === p.id} onClick={() => setPestana(p.id)} className={`flex-1 px-3 py-2 text-sm ${pestana === p.id ? "border-b-2 border-slate-900 font-medium" : "text-slate-500"}`}>{p.etiqueta}</button>))}
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-3" role="tabpanel">
            {pestana === "resumen" && <Situacion visible={pestana === "resumen"} />}
            {pestana === "parte" && <ParteTurnoView visible={pestana === "parte"} />}
            {pestana === "parecidos" && <ParesSimilares visible={pestana === "parecidos"} />}
          </div>
        </div>
      )}
    </div>
  );
}
