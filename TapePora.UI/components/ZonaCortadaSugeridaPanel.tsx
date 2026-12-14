"use client";

import { useEffect, useState } from "react";

import { CLAVE_DESCARTADOS, leerDescartados, guardarDescartados } from "@/lib/sonar";
import { mostrarAviso } from "@/lib/avisoFlotante";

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

      descartar(s.id); setUltimaCreada(zona); setMensaje("Zona cortada creada. Revisala en Zonas cortadas."); setMensajeError(false); mostrarAviso("Zona cortada creada"); await recargar();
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
    <div className="seccion">
      <p className="tipo">Zona cortada sugerida</p>
      {sugerencias.length === 0 ? <p className="vacio">No hay sugerencias de zona cortada.</p> : (
        <ul className="seccion" aria-label="Sugerencias de zona cortada">
          {sugerencias.map((s) => (
            <li key={s.id} className="tarjeta">
              <p className="motivo">{s.mensaje}</p>
              <p className="detalle">{s.descripcion}</p>
              {s.direccion && <p className="detalle">{s.direccion}</p>}
              <p className="meta">{s.lat.toFixed(5)}, {s.lng.toFixed(5)} · {(s.reporteIds ?? []).length} reporte{(s.reporteIds ?? []).length === 1 ? "" : "s"}</p>
              <div className="acciones"><button type="button" onClick={() => void aceptar(s)} className="tp-boton tp-boton-primario">Aceptar</button><button type="button" onClick={() => editar(s)} className="tp-boton tp-boton-secundario">Editar</button><button type="button" onClick={() => descartar(s.id)} className="tp-boton tp-boton-secundario">Descartar</button></div>
            </li>
          ))}
        </ul>
      )}
      {editando && (
        <div className="editor">
          <p className="tipo">Editar sugerencia</p>
          <label>Descripción<input value={editandoDescripcion} onChange={(e) => setEditandoDescripcion(e.target.value)} placeholder="Descripción" /></label>
          <label>Dirección<input value={editandoDireccion} onChange={(e) => setEditandoDireccion(e.target.value)} placeholder="Dirección" /></label>
          <div className="acciones"><button type="button" onClick={guardarEdicion} className="tp-boton tp-boton-primario">Guardar edición</button><button type="button" onClick={() => setEditando(null)} className="tp-boton tp-boton-secundario">Cancelar</button></div>
        </div>
      )}
      {mensaje && <p className={mensajeError ? "error" : "mensaje"} role="status">{mensaje}</p>}
      {ultimaCreada && <div className="acciones"><button type="button" onClick={() => void deshacer()} className="tp-boton tp-boton-secundario">Levantar (deshacer)</button></div>}
    </div>
  );
}
