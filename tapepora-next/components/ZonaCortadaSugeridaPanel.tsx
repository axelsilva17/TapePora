"use client";

import { useEffect, useState } from "react";

import { CLAVE_DESCARTADOS, leerDescartados, guardarDescartados } from "@/lib/sonar";

export interface ZonaCortadaSugerida { descripcion: string; direccion: string | null; lat: number; lng: number; reporteIds: string[]; mensaje: string }
export type Sugerencia = ZonaCortadaSugerida & { id: string };

interface ZonaCortada { id: string; descripcion: string; direccion: string | null; lat: number; lng: number; estado: string }

function idSugerencia(s: ZonaCortadaSugerida): string { return s.reporteIds?.length ? s.reporteIds.join("-") : `${s.lat}-${s.lng}`; }

export function ZonaCortadaSugeridaPanel({ visible }: { visible: boolean }) {
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [descartados, setDescartados] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState(false);
  const [ultimaCreada, setUltimaCreada] = useState<ZonaCortada | null>(null);
  // editar + guardarEdicion (sugerencia aceptada con ajustes antes de crear)
  const [editando, setEditando] = useState<Sugerencia | null>(null);
  const [editandoDescripcion, setEditandoDescripcion] = useState("");
  const [editandoDireccion, setEditandoDireccion] = useState("");

  async function recargar() {
    try {
      const respuesta = await fetch("/api/copiloto/sugerir-zona-cortada", { credentials: "include" });
      if (!respuesta.ok) return; const lista = (await respuesta.json()) as ZonaCortadaSugerida[]; const descartadosLocal = leerDescartados();
      const mapeadas = (Array.isArray(lista) ? lista : []).map((x) => ({ ...x, id: idSugerencia(x) })).filter((x) => !descartadosLocal.includes(x.id)); setSugerencias(mapeadas); setDescartados(descartadosLocal);
    } catch { /* el panel sigue con lo que haya */ }
  }

  useEffect(() => { if (visible) void recargar(); }, [visible]);

  async function aceptar(s: Sugerencia) {
    try {
      const respuesta = await fetch("/api/zonas", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ descripcion: s.descripcion.trim() || "Zona cortada sugerida", direccion: s.direccion?.trim() || null, lat: s.lat, lng: s.lng, reporteId: s.reporteIds?.[0] ?? null }) });
      if (!respuesta.ok) throw new Error(); const zona = (await respuesta.json()) as ZonaCortada;

      await Promise.all((s.reporteIds ?? []).slice(1).map(async (reporteId) => {
        const respuesta = await fetch(`/api/zonas/${zona.id}/vincular`, { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ reporteId, tareaId: null }) });
        if (!respuesta.ok) throw new Error(String(respuesta.status));
      }));

      descartar(s.id); setUltimaCreada(zona); setMensaje("Zona cortada creada. Revisala en Zonas cortadas."); setMensajeError(false); await recargar();
    } catch { setMensaje("No se pudo crear la zona o vincular todos los reportes. Revisá los datos."); setMensajeError(true); }
  }

  async function deshacer() {
    if (!ultimaCreada) return; try { const r = await fetch(`/api/zonas/${ultimaCreada.id}/levantar`, { method: "PATCH", headers: { "content-type": "application/json" }, credentials: "include", body: "{}" }); if (!r.ok) throw new Error(); setUltimaCreada(null); setMensaje("Zona levantada."); await recargar(); }
    catch { setMensaje("No se pudo deshacer."); setMensajeError(true); }
  }

  function descartar(id: string) { setSugerencias((actual) => actual.filter((s) => s.id !== id)); const next = descartados.includes(id) ? descartados : [...descartados, id]; setDescartados(next); guardarDescartados(next); }
  function editar(s: Sugerencia) { setEditando(s); setEditandoDescripcion(s.descripcion); setEditandoDireccion(s.direccion ?? ""); }
  function guardarEdicion() { if (!editando) return; const editada = { ...editando, descripcion: editandoDescripcion, direccion: editandoDireccion.trim() || null }; setEditando(null); void aceptar(editada); }
  // persistencia local honesta: clave compartida con CopilotoOperativo
  void CLAVE_DESCARTADOS;

  if (!visible) return null;

  return (
    <div className="space-y-2 border-t border-slate-100 pt-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Zona cortada sugerida</h4>
      {sugerencias.length === 0 ? <p className="text-xs text-slate-500">No hay sugerencias de zona cortada.</p> : (
        <ul className="space-y-2">
          {sugerencias.map((s) => (
            <li key={s.id} className="rounded-md border border-slate-200 p-2 text-sm">
              <p className="font-medium">{s.mensaje}</p><p className="mt-1 text-xs">{s.descripcion}</p>
              {s.direccion && <p className="text-xs text-slate-500">{s.direccion}</p>}
              <p className="mt-1 text-xs text-slate-500">{s.lat.toFixed(5)}, {s.lng.toFixed(5)} · {(s.reporteIds ?? []).length} reporte{(s.reporteIds ?? []).length === 1 ? "" : "s"}</p>
              <div className="mt-2 flex gap-2"><button type="button" onClick={() => void aceptar(s)} className="rounded-md bg-slate-900 px-2 py-1 text-xs text-white hover:bg-slate-800">Aceptar</button><button type="button" onClick={() => editar(s)} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">Editar</button><button type="button" onClick={() => descartar(s.id)} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">Descartar</button></div>
            </li>
          ))}
        </ul>
      )}
      {editando && (
        <div className="space-y-2 rounded-md border border-slate-300 p-2">
          <h5 className="text-xs font-semibold">Editar sugerencia</h5>
          <input value={editandoDescripcion} onChange={(e) => setEditandoDescripcion(e.target.value)} placeholder="Descripción" className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm" />
          <input value={editandoDireccion} onChange={(e) => setEditandoDireccion(e.target.value)} placeholder="Dirección" className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm" />
          <div className="flex gap-2"><button type="button" onClick={guardarEdicion} className="rounded-md bg-slate-900 px-2 py-1 text-xs text-white hover:bg-slate-800">Guardar edición</button><button type="button" onClick={() => setEditando(null)} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">Cancelar</button></div>
        </div>
      )}
      {mensaje && <p className={`text-xs ${mensajeError ? "text-red-700" : "text-green-700"}`} role="status">{mensaje}</p>}
      {ultimaCreada && <button type="button" onClick={() => void deshacer()} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">Levantar (deshacer)</button>}
    </div>
  );
}
