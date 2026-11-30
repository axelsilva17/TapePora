import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { obtenerCuadrillas, type CuadrillaDto } from "../api/cuadrillas";
import {
  nivelParaClasificacion,
  numeroReporte,
  obtenerReportePorId,
  ubicacionReporte,
  type Reporte,
} from "../api/reportes";
import {
  asignarTarea,
  obtenerHistorialTarea,
  obtenerTareaPorId,
  type HistorialTareaDto,
  type TareaDto,
} from "../api/tareas";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  BannerExito,
  BannerInfo,
  Boton,
  Clasificacion,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  MapaZonaReporte,
  Tarjeta,
  type EstadoTareaValor,
} from "../componentes/ui";
import estilos from "./DetalleTareaCoe.module.css";

function etiquetaEstado(estado: string): EstadoTareaValor {
  if (estado === "EnCamino") return "En camino";
  if (estado === "Libre" || estado === "Resuelto") return estado;
  return "Sin asignar";
}

function formatearFecha(iso: string | null): string {
  if (!iso) return "Sin fecha";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DetalleTareaCoe() {
  const { id } = useParams<{ id: string }>();
  const [tarea, setTarea] = useState<TareaDto | null>(null);
  const [historial, setHistorial] = useState<HistorialTareaDto[]>([]);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [cuadrillaId, setCuadrillaId] = useState("");
  const [cargando, setCargando] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!id) {
      setCargando(false);
      return;
    }
    let activo = true;
    setCargando(true);
    setError(null);
    setErrorReporte(null);
    setMensaje(null);

    Promise.all([obtenerTareaPorId(id), obtenerHistorialTarea(id), obtenerCuadrillas()])
      .then(async ([datosTarea, datosHistorial, datosCuadrillas]) => {
        if (!activo) return;
        setTarea(datosTarea);
        setHistorial(datosHistorial);
        setCuadrillas(datosCuadrillas);
        setCuadrillaId(datosTarea.cuadrillaId ?? "");
        try {
          const datosReporte = await obtenerReportePorId(datosTarea.reporteId);
          if (activo) setReporte(datosReporte);
        } catch {
          if (activo) setErrorReporte("No se pudo cargar el reporte de origen.");
        }
      })
      .catch(() => {
        if (!activo) return;
        setTarea(null);
        setError("No se pudo cargar la tarea. Puede que no exista o no tengas acceso.");
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [id, intento]);

  async function reasignar() {
    if (!id || !cuadrillaId || guardando) return;
    setGuardando(true);
    setMensaje(null);
    try {
      const actualizada = await asignarTarea(id, { cuadrillaId });
      setTarea(actualizada);
      const datosHistorial = await obtenerHistorialTarea(id);
      setHistorial(datosHistorial);
      setMensaje({ tipo: "exito", texto: "La cuadrilla fue asignada correctamente." });
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudo asignar la cuadrilla. Intentá nuevamente." });
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  if (error || !tarea) {
    return (
      <>
        <EncabezadoPagina titulo="Detalle de tarea" />
        <Tarjeta className={estilos.panel}>
          <p className={estilos.vacioTitulo}>No se pudo cargar la tarea</p>
          <p className={estilos.vacioTexto}>{error ?? "No hay una tarea con ese identificador."}</p>
          <div className={estilos.acciones}>
            <Boton onClick={() => setIntento((v) => v + 1)}>Reintentar</Boton>
            <Boton variante="secundario" to="/tareas">Volver a tareas</Boton>
          </div>
        </Tarjeta>
      </>
    );
  }

  const nivel = reporte ? nivelParaClasificacion(reporte.nivel) : null;

  return (
    <>
      <EncabezadoPagina
        titulo={`Detalle de tarea ${numeroReporte(tarea.reporteNumero)}`}
        descripcion="Detalle guardado en el servidor, con historial real y reasignación de cuadrilla."
      />

      <div className={estilos.grilla}>
        <div className={estilos.columna}>
          <Tarjeta className={estilos.panel}>
            <p className={estilos.identificador}>{numeroReporte(tarea.reporteNumero)}</p>
            <div className={estilos.filaPildora}>
              <EstadoTarea estado={etiquetaEstado(tarea.estado)} />
            </div>
            <h2 className={estilos.titulo}>{tarea.descripcion || "Sin descripción"}</h2>
            <p className={estilos.meta}>Creada: {formatearFecha(tarea.createdAt)}</p>
            <p className={estilos.meta}>Asignada: {formatearFecha(tarea.asignadaEn)}</p>
            <p className={estilos.meta}>Cuadrilla: {tarea.cuadrillaNombre ?? "Sin cuadrilla"}</p>
            <p className={estilos.meta}>Estado del reporte: {tarea.reporteEstado || "No disponible"}</p>
            <p className={estilos.nota}>
              El estado del reporte se sincroniza solo dentro de los estados permitidos por la base actual
              (Pendiente, Clasificado, Error). La resolución operativa se registra en la tarea.
            </p>
          </Tarjeta>

          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Reporte de origen</h2>
            {errorReporte ? (
              <p className={estilos.vacioTexto}>{errorReporte}</p>
            ) : reporte ? (
              <>
                <p className={estilos.meta}>{ubicacionReporte(reporte)}</p>
                {nivel ? <div className={estilos.filaPildora}><Clasificacion nivel={nivel} /></div> : <p className={estilos.meta}>Sin clasificar</p>}
                {reporte.fotoUrl ? <FotoReporte src={reporte.fotoUrl} alt="Foto del reporte de origen" /> : <p className={estilos.vacioTexto}>Sin foto disponible</p>}
                <MapaZonaReporte lat={reporte.lat} lng={reporte.lng} etiqueta={numeroReporte(reporte.numero)} />
                <Boton variante="secundario" to={`/reportes/${reporte.id}/revisar`}>Ver reporte completo</Boton>
              </>
            ) : (
              <p className={estilos.vacioTexto}>Cargando reporte…</p>
            )}
          </Tarjeta>
        </div>

        <div className={estilos.columna}>
          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Asignación</h2>
            <p className={estilos.texto}>
              Podés asignar o reasignar la tarea a una cuadrilla activa. La asignación no cambia el estado de la tarea.
            </p>
            {cuadrillas.length === 0 ? (
              <p className={estilos.vacioTexto}>No hay cuadrillas activas disponibles.</p>
            ) : (
              <label className={estilos.campo}>
                <span className={estilos.etiqueta}>Cuadrilla</span>
                <select
                  className={estilos.selector}
                  value={cuadrillaId}
                  onChange={(e) => setCuadrillaId(e.target.value)}
                >
                  <option value="">Seleccioná una cuadrilla</option>
                  {cuadrillas.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </label>
            )}
            {mensaje ? (
              mensaje.tipo === "exito" ? <BannerExito>{mensaje.texto}</BannerExito> : <BannerInfo titulo="No se pudo completar la acción">{mensaje.texto}</BannerInfo>
            ) : null}
            <div className={estilos.acciones}>
              <Boton onClick={reasignar} disabled={!cuadrillaId || guardando}>
                {guardando ? "Guardando…" : tarea.cuadrillaId ? "Reasignar cuadrilla" : "Asignar cuadrilla"}
              </Boton>
              <Boton variante="secundario" to="/tareas">Volver a tareas</Boton>
            </div>
          </Tarjeta>

          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Instrucciones</h2>
            <p className={estilos.texto}>{tarea.instrucciones ?? "Esta tarea no tiene instrucciones cargadas."}</p>
          </Tarjeta>

          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Historial de estados</h2>
            {historial.length === 0 ? (
              <p className={estilos.vacioTexto}>Todavía no hay cambios de estado registrados.</p>
            ) : (
              <ul className={estilos.historial}>
                {historial.map((cambio) => (
                  <li key={cambio.id} className={estilos.historialFila}>
                    <span className={estilos.meta}>{formatearFecha(cambio.cambiadoEn)}</span>
                    <span className={estilos.texto}>
                      {cambio.estadoAnterior
                        ? `${etiquetaEstado(cambio.estadoAnterior)} → ${etiquetaEstado(cambio.estadoNuevo)}`
                        : etiquetaEstado(cambio.estadoNuevo)}
                    </span>
                    {cambio.observacion ? <span className={estilos.nota}>{cambio.observacion}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una inteligencia artificial que puede equivocarse.
        TapePorãApp no reemplaza a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
