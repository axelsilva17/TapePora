"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { claseClasificacion } from "@/components/Pildora";
import { mostrarAviso } from "@/lib/avisoFlotante";

export interface DatosTareaDesdeReporte {
  reporteId: string;
  fotoUrl: string | null;
  direccion: string | null;
  descripcion: string;
  identificador: string;
  lat: number | null;
  lng: number | null;
  nivel: string | null;
  tareaId?: string | null;
  tareaEstado?: string | null;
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

function nivelParaClasificacion(nivel: string | null): string | null {
  switch (nivel) {
    case "SePuedePasar":
      return "Se puede pasar";
    case "Precaucion":
      return "Precaución";
    case "NoSePuedePasar":
      return "No se puede pasar";
    default:
      return null;
  }
}

function clasificacionParaNivel(valor: string): string {
  switch (valor) {
    case "Se puede pasar":
      return "SePuedePasar";
    case "Precaución":
      return "Precaucion";
    case "No se puede pasar":
      return "NoSePuedePasar";
    default:
      return valor;
  }
}

const OPCIONES_CLASIFICACION = [
  { valor: "Se puede pasar", descripcion: "Vía despejada, sin obstáculos para el tránsito." },
  { valor: "Precaución", descripcion: "Se puede avanzar con cuidado; puede haber agua o residuos." },
  { valor: "No se puede pasar", descripcion: "Corte total: la vía no es transitable." },
];

export default function CrearTarea({ datosReporte }: { datosReporte: DatosTareaDesdeReporte | null }) {
  const router = useRouter();
  const tieneReporte = typeof datosReporte?.reporteId === "string" && datosReporte.reporteId.length > 0;

  const [nivelElegido, setNivelElegido] = useState<string | null>(nivelParaClasificacion(datosReporte?.nivel ?? null));
  const [descripcion, setDescripcion] = useState("");
  const [instrucciones, setInstrucciones] = useState("");
  const [cuadrillaId, setCuadrillaId] = useState("");
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [cargandoCuadrillas, setCargandoCuadrillas] = useState(false);
  const [errorCuadrillas, setErrorCuadrillas] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [sugiriendoBorrador, setSugiriendoBorrador] = useState(false);
  const [mensajeBorrador, setMensajeBorrador] = useState<string | null>(null);
  const [zonaDescripcion, setZonaDescripcion] = useState("");

  // carga de cuadrillas (una vez, cuando hay reporte)
  useEffect(() => {
    if (!tieneReporte) return;
    let activo = true;
    setCargandoCuadrillas(true);
    setErrorCuadrillas(null);

    fetch("/api/cuadrillas", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<CuadrillaDto[]>) : Promise.reject(new Error(String(r.status)))))
      .then((lista) => { if (activo) setCuadrillas(lista); })
      .catch(() => { if (activo) setErrorCuadrillas("El servidor no devolvió las cuadrillas activas. Intentá nuevamente."); })
      .finally(() => { if (activo) setCargandoCuadrillas(false); });

    return () => { activo = false; };
  }, [tieneReporte]);

  async function sugerirBorrador() {
    if (!datosReporte || sugiriendoBorrador) return;
    setSugiriendoBorrador(true);
    setMensajeBorrador(null);
    try {
      const respuesta = await fetch(`/api/copiloto/borrador-tarea/${datosReporte.reporteId}`, { credentials: "include" });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      const borrador = (await respuesta.json()) as BorradorTarea;
      setDescripcion(borrador.titulo);
      setInstrucciones(borrador.instrucciones);
      setMensajeBorrador(`Borrador sugerido (${borrador.prioridad}). Revisalo antes de asignar.`);
    } catch {
      setMensajeBorrador("Tiky no está disponible.");
    } finally {
      setSugiriendoBorrador(false);
    }
  }

  async function confirmar() {
    if (!datosReporte || guardando) return;
    setGuardando(true);
    setErrorGuardado(null);
    try {
      // clasificación del reporte: persistir la clasificación elegida
      if (nivelElegido) {
        const clasificacion = await fetch(`/api/reportes/${datosReporte.reporteId}/clasificacion`, { method: "PATCH", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ nivel: clasificacionParaNivel(nivelElegido) }) }); if (!clasificacion.ok) throw new Error(String(clasificacion.status));
      }

      const respuesta = await fetch("/api/tareas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          reporteId: datosReporte.reporteId,
          descripcion: descripcion.trim() || null,
          instrucciones: instrucciones.trim() || null,
          cuadrillaId: cuadrillaId || null,
        }),
      });
      if (!respuesta.ok) throw new Error(String(respuesta.status));

      // zona cortada asociada (opcional), requiere coordenadas reales
      if (zonaDescripcion.trim()) {
        if (datosReporte.lat == null || datosReporte.lng == null) throw new Error("sin coordenadas reales");
        const zona = await fetch("/api/zonas", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ descripcion: zonaDescripcion.trim() || `Zona cortada - ${datosReporte.direccion ?? "reporte"}`, direccion: datosReporte.direccion ?? null, lat: datosReporte.lat, lng: datosReporte.lng, reporteId: datosReporte.reporteId }) }); if (!zona.ok) throw new Error(String(zona.status));
      }

      mostrarAviso("Tarea creada y asignada");
      router.push("/tareas");
    } catch {
      setErrorGuardado("No se pudo guardar la tarea. Verificá los datos e intentá nuevamente.");
      mostrarAviso("No se pudo guardar la tarea", "error");
    } finally {
      setGuardando(false);
    }
  }

  if (!tieneReporte || !datosReporte) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Crear y asignar tarea</h1>
        <p className="text-sm text-slate-600">La asignación la decide el operador a partir de un reporte guardado.</p>
        <div className="rounded-lg border border-dashed border-[var(--color-menta)] bg-white p-8 text-center">
          <p className="font-medium">No hay reporte seleccionado</p>
          <p className="mt-1 text-sm text-slate-500">Elegí un reporte guardado desde el listado para preparar una tarea.</p>
          <Link href="/reportes" className="tp-boton tp-boton-primario mt-4">
            Volver a reportes
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Crear y asignar tarea</h1>
        <p className="text-sm text-slate-600">Revisá el reporte de origen, completá la tarea y, si querés, asignala a una cuadrilla activa.</p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* reporte origen */}
        <div className="space-y-3 rounded-lg border border-[var(--color-menta)] bg-white p-4">
          <h2 className="text-sm font-semibold">Reporte de origen {datosReporte.identificador}</h2>
          {nivelElegido ? (
            <span className={`pildora ${claseClasificacion(nivelElegido)}`}>{nivelElegido}</span>
          ) : (
            <span className="text-xs text-slate-500">Sin clasificar</span>
          )}
          {datosReporte.tareaId && (
            <div className="rounded-md border border-[var(--color-menta)] bg-slate-50 px-3 py-2 text-sm">
              Este reporte ya tiene una tarea.{" "}
              <Link href={`/tareas/${datosReporte.tareaId}`} className="underline">
                Ver tarea
              </Link>
            </div>
          )}
          <p className="text-sm">{datosReporte.direccion ?? "Sin dirección"}</p>
          {datosReporte.fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={datosReporte.fotoUrl} alt="Foto del reporte" className="mx-auto block max-h-48 w-auto max-w-full rounded-md object-contain" />
          ) : (
            <p className="text-sm text-slate-500">Sin foto disponible</p>
          )}
          <div>
            <p className="text-xs text-slate-500">Comentario original</p>
            <p className="text-sm">{datosReporte.descripcion || "Sin comentario"}</p>
          </div>

          {/* clasificación del reporte; se persiste al confirmar */}
          <fieldset className="space-y-2 border-t border-[var(--color-menta)] pt-3">
            <legend className="text-sm font-medium">Clasificación del reporte</legend>
            {OPCIONES_CLASIFICACION.map((opcion) => (
              <label key={opcion.valor} className="flex items-start gap-2 text-sm">
                <input type="radio" name="clasificacion-reporte" checked={nivelElegido === opcion.valor} onChange={() => setNivelElegido(opcion.valor)} className="mt-1" />
                <span>
                  <span className="font-medium">{opcion.valor}</span>
                  <span className="block text-xs text-slate-500">{opcion.descripcion}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="text-xs text-slate-500">Nivel seleccionado: {nivelElegido ?? "Sin clasificar"}</p>

          <Link href={`/reportes/${datosReporte.reporteId}`} className="tp-boton tp-boton-secundario">
            Consultar reporte completo
          </Link>
        </div>

        {/* formulario */}
        <div className="space-y-4 rounded-lg border border-[var(--color-menta)] bg-white p-4">
          <h2 className="text-sm font-semibold">Datos de la tarea</h2>

          <button type="button" onClick={sugerirBorrador} disabled={sugiriendoBorrador} className="tp-boton tp-boton-secundario">
            {sugiriendoBorrador ? "Sugiriendo…" : "Sugerir borrador"}
          </button>
          {mensajeBorrador && <p className="text-xs text-slate-500" role="status">{mensajeBorrador}</p>}

          <div>
            <label htmlFor="tarea-descripcion" className="block text-sm font-medium">Descripción</label>
            <input id="tarea-descripcion" placeholder="Si se deja vacía, se usa el comentario del reporte" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
          </div>

          <div>
            <label htmlFor="tarea-cuadrilla" className="block text-sm font-medium">Cuadrilla</label>
            {cargandoCuadrillas ? (
              <p className="mt-1 text-sm text-slate-500" role="status">Cargando cuadrillas.</p>
            ) : errorCuadrillas ? (
              <p className="mt-1 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errorCuadrillas}</p>
            ) : cuadrillas.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">No hay cuadrillas activas disponibles. Podés crear la tarea sin asignar.</p>
            ) : (
              <select id="tarea-cuadrilla" value={cuadrillaId} onChange={(e) => setCuadrillaId(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2">
                <option value="">Sin asignar por ahora</option>
                {cuadrillas.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label htmlFor="tarea-instrucciones" className="block text-sm font-medium">Instrucciones para la cuadrilla</label>
            <textarea id="tarea-instrucciones" rows={3} placeholder="Instrucciones para la cuadrilla" value={instrucciones} onChange={(e) => setInstrucciones(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
          </div>

          {/* zona cortada asociada (opcional) */}
          <div>
            <label htmlFor="tarea-zona" className="block text-sm font-medium">Zona cortada (opcional)</label>
            <input id="tarea-zona" placeholder="Descripción de la zona" value={zonaDescripcion} onChange={(e) => setZonaDescripcion(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
            <p className="mt-1 text-xs text-slate-500">{datosReporte.lat == null || datosReporte.lng == null ? "No se puede crear sin coordenadas reales." : "Se crea al guardar con coordenadas reales."}</p>
          </div>

          {errorGuardado && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errorGuardado}</p>}

          <button type="button" onClick={confirmar} disabled={cargandoCuadrillas || guardando} className="tp-boton tp-boton-primario tp-boton-ancho">
            {guardando ? "Guardando…" : cuadrillaId ? "Confirmar asignación" : "Crear tarea sin asignar"}
          </button>
          <Link href="/reportes" className="tp-boton tp-boton-secundario tp-boton-ancho">
            Volver a reportes
          </Link>
        </div>
      </div>
    </section>
  );
}
