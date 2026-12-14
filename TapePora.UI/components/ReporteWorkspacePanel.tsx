"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { Reporte } from "@/lib/types";
import { mostrarAviso } from "@/lib/avisoFlotante";

const CLASIFICACIONES = ["Se puede pasar", "Precaución", "No se puede pasar"] as const;
type ClasificacionValor = (typeof CLASIFICACIONES)[number];

function clasificacionParaNivel(valor: ClasificacionValor): string {
  switch (valor) {
    case "Se puede pasar":
      return "SePuedePasar";
    case "Precaución":
      return "Precaucion";
    case "No se puede pasar":
      return "NoSePuedePasar";
  }
}

function nivelUiDe(nivel?: string | null): ClasificacionValor | null {
  if (nivel === "SePuedePasar") return "Se puede pasar";
  if (nivel === "Precaucion") return "Precaución";
  if (nivel === "NoSePuedePasar") return "No se puede pasar";
  return null;
}

interface CuadrillaDto {
  id: string;
  nombre: string;
  activa: boolean;
}

interface BorradorTarea {
  titulo: string;
  instrucciones: string;
  prioridad: string;
}

function numeroReporte(numero?: number | null): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function ubicacionReporte(reporte: Reporte): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;
  if (reporte.lat != null && reporte.lng != null) return `${reporte.lat}, ${reporte.lng}`;
  return "Sin ubicación escrita";
}

function coordenadasReporte(reporte: Reporte): string | null {
  if (reporte.lat == null || reporte.lng == null) return null;
  return `${reporte.lat.toFixed(5)}, ${reporte.lng.toFixed(5)}`;
}

function direccionReporte(reporte: Reporte): string {
  return reporte.direccion?.trim() || "Sin dirección";
}

export function ReporteWorkspacePanel({
  reporte,
  mostrarFicha = true,
}: {
  reporte: Reporte | null;
  onCambiarReporte?: (reporte: Reporte) => void;
  onCrearTarea?: (reporteId: string, tarea: unknown) => void;
  mostrarFicha?: boolean;
}) {
  const router = useRouter();
  const [nivelElegido, setNivelElegido] = useState<ClasificacionValor | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [instrucciones, setInstrucciones] = useState("");
  const [cuadrillaId, setCuadrillaId] = useState("");
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [zonaDescripcion, setZonaDescripcion] = useState("");
  const [zonaCreada, setZonaCreada] = useState(false);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState(false);

  const idReporte = reporte?.id ?? null;

  useEffect(() => {
    let activo = true;
    fetch("/api/cuadrillas", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<CuadrillaDto[]>) : Promise.reject(new Error())))
      .then((lista) => { if (activo) setCuadrillas(lista); })
      .catch(() => { if (activo) setCuadrillas([]); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    setNivelElegido(reporte ? nivelUiDe(reporte.nivel) : null);
    setDescripcion("");
    setInstrucciones("");
    setCuadrillaId("");
    setZonaDescripcion("");
    setZonaCreada(false);
    setMensaje(null);
    setMensajeError(false);
  }, [idReporte, reporte]);

  if (!reporte) return null;
  const datos = reporte;
  const nivelActual = nivelUiDe(datos.nivel);
  const esNoSePuedePasar = nivelActual === "No se puede pasar" || nivelElegido === "No se puede pasar";
  const cambioClasificacion = nivelElegido !== null && nivelElegido !== nivelActual;
  const tareaPendiente = !datos.tareaId && Boolean(descripcion.trim() || instrucciones.trim() || cuadrillaId);
  const zonaPendiente = !datos.zonaCortadaId && !zonaCreada && Boolean(zonaDescripcion.trim());
  const hayCambios = cambioClasificacion || tareaPendiente || zonaPendiente;

  function marcarCambio() { if (mensaje) setMensaje(null); }

  async function sugerirBorrador() {
    setSugiriendo(true);
    setMensaje(null);
    try {
      const respuesta = await fetch(`/api/copiloto/borrador-tarea/${datos.id}`, { credentials: "include" });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      const borrador = (await respuesta.json()) as BorradorTarea;
      setDescripcion(borrador.titulo);
      setInstrucciones(borrador.instrucciones);
      setMensaje(`Borrador sugerido (${borrador.prioridad}). Revisalo antes de guardar.`);
      setMensajeError(false);
    } catch {
      setMensaje("Tiky no está disponible.");
      setMensajeError(true);
    } finally { setSugiriendo(false); }
  }

  async function patchJson(url: string, body: unknown): Promise<Response> {
    return fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "include" });
  }
  async function postJson(url: string, body: unknown): Promise<Response> {
    return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "include" });
  }

  async function guardar() {
    if (guardando) return;
    if (!hayCambios) { setMensaje("No hay cambios para guardar."); setMensajeError(false); return; }

    setGuardando(true);
    setMensaje(null);
    const fallas: string[] = [];
    let guardadoAlgo = false;

    if (cambioClasificacion && nivelElegido) {
      try {
        const r = await patchJson(`/api/reportes/${datos.id}/clasificacion`, { nivel: clasificacionParaNivel(nivelElegido) });
        if (!r.ok) throw new Error();
        guardadoAlgo = true;
      } catch { fallas.push("la clasificación"); }
    }

    if (tareaPendiente) {
      try {
        const r = await postJson("/api/tareas", {
          reporteId: datos.id,
          descripcion: descripcion.trim() || null,
          instrucciones: instrucciones.trim() || null,
          cuadrillaId: cuadrillaId || null,
        });
        if (!r.ok) throw new Error();
        setDescripcion(""); setInstrucciones(""); setCuadrillaId("");
        guardadoAlgo = true;
      } catch { fallas.push("la tarea"); }
    }

    if (zonaPendiente) {
      if (datos.lat == null || datos.lng == null) {
        fallas.push("la zona cortada (el reporte no tiene coordenadas reales)");
      } else {
        try {
          const r = await postJson("/api/zonas", {
            descripcion: zonaDescripcion.trim() || `Zona cortada - ${ubicacionReporte(datos)}`,
            direccion: datos.direccion ?? null,
            lat: datos.lat,
            lng: datos.lng,
            reporteId: datos.id,
          });
          if (!r.ok) throw new Error();
          setZonaCreada(true); setZonaDescripcion("");
          guardadoAlgo = true;
        } catch { fallas.push("la zona cortada"); }
      }
    }

    setGuardando(false);
    if (fallas.length === 0) { setMensaje("Guardado con éxito"); setMensajeError(false); mostrarAviso("Reporte guardado"); }
    else if (guardadoAlgo) { setMensaje(`Se guardó el resto, pero falló ${fallas.join(" y ")}.`); setMensajeError(true); }
    else { setMensaje(`No se pudo guardar ${fallas.join(" y ")}.`); setMensajeError(true); mostrarAviso("No se pudo guardar el reporte", "error"); }

    if (guardadoAlgo) router.refresh();
  }

  return (
    <aside className="space-y-4 rounded-lg border border-[var(--color-menta)] bg-white p-4" aria-label="Operaciones del reporte">
      {mostrarFicha ? (
        <>
          <header className="space-y-1">
            <span className="text-sm font-semibold text-slate-500">{numeroReporte(datos.numero)}</span>
            <h2 className="text-lg font-semibold">{direccionReporte(datos)}</h2>
          </header>
          {datos.descripcion?.trim() && <p className="text-sm text-slate-600">{datos.descripcion.trim()}</p>}
          <div className="rounded-md bg-slate-100 p-2">
            {datos.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={datos.fotoUrl} alt="Foto del reporte" className="max-h-48 w-full rounded object-cover" />
            ) : (
              <p className="p-4 text-center text-sm text-slate-500">Sin foto disponible</p>
            )}
          </div>
        </>
      ) : (
        <h2 className="text-sm font-semibold">Operaciones del reporte</h2>
      )}

      {/* Clasificación */}
      <section className="space-y-2 border-t border-[var(--color-menta)] pt-3">
        <h3 className="text-sm font-semibold" id="clasificacion-titulo">Clasificación</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="clasificacion-titulo">
          {CLASIFICACIONES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={nivelElegido === c}
              onClick={() => { setNivelElegido(c); marcarCambio(); }}
              className={`rounded-md border px-3 py-1 text-sm ${nivelElegido === c ? "tp-boton tp-boton-primario" : "tp-boton tp-boton-secundario"}`}
            >
              {c}
            </button>
          ))}
        </div>
        {!nivelActual && !nivelElegido && <p className="text-xs text-slate-500">Sin clasificar todavía.</p>}
        {cambioClasificacion && <p className="text-xs text-amber-700">Cambio sin guardar</p>}
      </section>

      {/* Tarea */}
      <section className="space-y-2 border-t border-[var(--color-menta)] pt-3">
        <h3 className="text-sm font-semibold">Tarea</h3>
        {datos.tareaId ? (
          <Link href={`/tareas/${datos.tareaId}`} className="text-sm underline">Ver tarea</Link>
        ) : (
          <div className="space-y-2">
            <button type="button" onClick={sugerirBorrador} disabled={sugiriendo} className="rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-60">
              {sugiriendo ? "Sugiriendo…" : "Sugerir borrador"}
            </button>
            <div>
              <label htmlFor={`desc-${datos.id}`} className="block text-sm font-medium">Descripción</label>
              <input id={`desc-${datos.id}`} value={descripcion} onChange={(e) => { setDescripcion(e.target.value); marcarCambio(); }} placeholder="Descripción" className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
            </div>
            <div>
              <label htmlFor={`inst-${datos.id}`} className="block text-sm font-medium">Instrucciones</label>
              <textarea id={`inst-${datos.id}`} value={instrucciones} onChange={(e) => { setInstrucciones(e.target.value); marcarCambio(); }} placeholder="Instrucciones" rows={3} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
            </div>
            <div>
              <label htmlFor={`cuadrilla-${datos.id}`} className="block text-sm font-medium">Cuadrilla</label>
              <select id={`cuadrilla-${datos.id}`} value={cuadrillaId} onChange={(e) => { setCuadrillaId(e.target.value); marcarCambio(); }} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2">
                <option value="">Sin asignar</option>
                {cuadrillas.map((c) => (<option key={c.id} value={c.id}>{c.nombre}</option>))}
              </select>
            </div>
            <p className="text-xs text-slate-500">La tarea se crea al guardar.</p>
          </div>
        )}
      </section>

      {/* Zona cortada */}
      <details className={`rounded-md border border-[var(--color-menta)] p-3 ${esNoSePuedePasar ? "border-amber-300 bg-amber-50" : ""}`} open={esNoSePuedePasar}>
        <summary className="cursor-pointer text-sm font-semibold">Zona cortada</summary>
        {datos.zonaCortadaId || zonaCreada ? (
          <p className="mt-2 text-xs text-slate-600">Reporte vinculado a zona cortada.</p>
        ) : (
          <div className="mt-2 space-y-2">
            <label htmlFor={`zona-${datos.id}`} className="block text-sm font-medium">Descripción zona cortada</label>
            <input id={`zona-${datos.id}`} value={zonaDescripcion} onChange={(e) => { setZonaDescripcion(e.target.value); marcarCambio(); }} placeholder="Descripción zona cortada" className="w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
            <p className="text-xs text-slate-500">
              {datos.lat == null || datos.lng == null ? "El reporte no tiene coordenadas reales: no se puede crear la zona." : "La zona se crea al guardar."}
            </p>
          </div>
        )}
        <Link href="/zonas-cortadas" className="mt-2 inline-block text-sm underline">Ver zonas cortadas</Link>
      </details>

      {mostrarFicha && (
        <section className="space-y-1 border-t border-[var(--color-menta)] pt-3">
          <h3 className="text-sm font-semibold">Ubicación</h3>
          <p className="text-xs text-slate-600">{coordenadasReporte(datos) ?? "Sin coordenadas"}</p>
          <Link href={`/?reporte=${datos.id}`} className="text-sm underline">Ver en mapa</Link>
        </section>
      )}

      <div className="rounded-md border border-[var(--color-menta)] bg-[var(--primitiva-verde-50)] px-3 py-2 text-xs text-[var(--color-texto-principal)]">
        <p className="font-medium">COE confirma</p>
        <p>La IA sugiere; vos revisás y confirmás con Guardar.</p>
      </div>

      <footer className="space-y-2 border-t border-[var(--color-menta)] pt-3">
        {mensaje ? (
          <p className={`text-xs ${mensajeError ? "text-red-700" : "text-green-700"}`} role="status">{mensaje}</p>
        ) : (
          <p className="text-xs text-slate-500">{hayCambios ? "Hay cambios sin guardar." : "Todo guardado."}</p>
        )}
        <button type="button" onClick={guardar} disabled={guardando} className="tp-boton tp-boton-primario tp-boton-ancho">
          {guardando ? "Guardando…" : "Guardar"}
        </button>
      </footer>
    </aside>
  );
}
