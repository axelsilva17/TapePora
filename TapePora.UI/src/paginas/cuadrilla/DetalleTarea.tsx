import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  nivelParaClasificacion,
  numeroReporte,
  obtenerReportePorId,
  ubicacionReporte,
  type Reporte,
} from "../../api/reportes";
import {
  cambiarEstadoTarea,
  obtenerTareaPorId,
  type TareaDto,
} from "../../api/tareas";
import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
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
} from "../../componentes/ui";
import estilos from "./DetalleTarea.module.css";

function etiquetaEstado(estado: string): EstadoTareaValor {
  if (estado === "EnCamino") return "En camino";
  if (estado === "Libre" || estado === "Resuelto") return estado;
  return "Sin asignar";
}

function formatearFecha(iso: string): string {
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

type Mensaje = { tipo: "exito" | "error"; texto: string };

export function DetalleTarea() {
  const { id } = useParams<{ id: string }>();
  const [tarea, setTarea] = useState<TareaDto | null>(null);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
  const [accion, setAccion] = useState<"EnCamino" | "Resuelto" | null>(null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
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
    setReporte(null);

    obtenerTareaPorId(id)
      .then(async (datos) => {
        if (!activo) return;
        setTarea(datos);

        try {
          const datosReporte = await obtenerReportePorId(datos.reporteId);
          if (activo) setReporte(datosReporte);
        } catch {
          if (activo) {
            setErrorReporte(
              "No se pudo cargar la información del reporte de origen.",
            );
          }
        }
      })
      .catch(() => {
        if (!activo) return;
        setTarea(null);
        setError(
          "No se pudo cargar la tarea. Puede que el identificador no exista.",
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [id, intento]);

  async function avanzar(estado: "EnCamino" | "Resuelto") {
    if (!id || accion) return;
    setAccion(estado);
    setMensaje(null);

    try {
      const actualizada = await cambiarEstadoTarea(id, {
        estado,
        observacion: null,
      });
      setTarea(actualizada);
      setMensaje({
        tipo: "exito",
        texto:
          estado === "EnCamino"
            ? "La tarea se marcó en camino."
            : "La tarea se marcó como resuelta.",
      });
    } catch {
      setMensaje({
        tipo: "error",
        texto: "No se pudo actualizar el estado. Intentá nuevamente.",
      });
    } finally {
      setAccion(null);
    }
  }

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  if (error || !tarea) {
    return (
      <>
        <EncabezadoPagina titulo="Detalle de tarea" />
        <Tarjeta className={estilos.tarjetaTarea}>
          <p className={estilos.vacioTitulo}>No se pudo cargar la tarea</p>
          <p className={estilos.vacioTexto}>
            {error ?? "No hay una tarea con ese identificador."}
          </p>
          <Boton onClick={() => setIntento((valor) => valor + 1)}>
            Reintentar
          </Boton>
          <Boton
            variante="secundario"
            to="/cuadrilla/mis-tareas"
            className={estilos.botonVolver}
          >
            Volver a mis tareas
          </Boton>
        </Tarjeta>
      </>
    );
  }

  const nivel = reporte ? nivelParaClasificacion(reporte.nivel) : null;
  const puedeMarcarEnCamino = tarea.estado === "Libre";
  const puedeMarcarResuelta = tarea.estado !== "Resuelto";

  return (
    <>
      <EncabezadoPagina titulo="Detalle de tarea" />

      <div className={estilos.grilla}>
        <div className={estilos.columnaIzquierda}>
          <Tarjeta className={estilos.tarjetaTarea}>
            <p className={estilos.identificador}>
              {numeroReporte(tarea.reporteNumero)}
            </p>
            <div className={estilos.filaPildora}>
              <EstadoTarea estado={etiquetaEstado(tarea.estado)} />
            </div>
            <h2 className={estilos.tituloTarea}>{tarea.descripcion}</h2>
            <p className={estilos.ubicacion}>
              {reporte ? ubicacionReporte(reporte) : "Ubicación no disponible"}
            </p>
            <p className={estilos.meta}>
              Creada: {formatearFecha(tarea.createdAt)}
            </p>
            {tarea.cuadrillaNombre ? (
              <p className={estilos.meta}>
                Cuadrilla: {tarea.cuadrillaNombre}
              </p>
            ) : null}
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaMapa}>
            <h2 className={estilos.tituloPanel}>Zona del reporte</h2>
            {errorReporte ? (
              <p className={estilos.vacioTexto}>{errorReporte}</p>
            ) : reporte ? (
              <>
                {reporte.fotoUrl ? (
                  <FotoReporte
                    src={reporte.fotoUrl}
                    alt="Foto del reporte de origen"
                  />
                ) : (
                  <p className={estilos.vacioTexto}>Sin foto disponible</p>
                )}
                <div className={estilos.mapa}>
                  <MapaZonaReporte
                    lat={reporte.lat}
                    lng={reporte.lng}
                    etiqueta={numeroReporte(reporte.numero)}
                  />
                </div>
              </>
            ) : (
              <p className={estilos.vacioTexto}>
                Cargando datos del reporte…
              </p>
            )}
          </Tarjeta>

          {mensaje ? (
            mensaje.tipo === "exito" ? (
              <BannerExito>{mensaje.texto}</BannerExito>
            ) : (
              <BannerInfo titulo="No se pudo completar la acción">
                {mensaje.texto}
              </BannerInfo>
            )
          ) : null}

          <div className={estilos.acciones}>
            {puedeMarcarEnCamino ? (
              <Boton onClick={() => avanzar("EnCamino")} disabled={accion !== null}>
                {accion === "EnCamino" ? "Marcando…" : "Marcar en camino"}
              </Boton>
            ) : null}
            {puedeMarcarResuelta ? (
              <Boton
                variante="secundario"
                onClick={() => avanzar("Resuelto")}
                disabled={accion !== null}
              >
                {accion === "Resuelto"
                  ? "Marcando…"
                  : "Marcar como resuelta"}
              </Boton>
            ) : null}
            {tarea.estado === "Resuelto" ? (
              <Boton to={`/cuadrilla/tareas/${id}/resuelta`}>
                Ver resumen de la tarea
              </Boton>
            ) : null}
            <Boton
              className={estilos.botonVolver}
              variante="secundario"
              to="/cuadrilla/mis-tareas"
            >
              Volver a mis tareas
            </Boton>
          </div>
        </div>

        <div className={estilos.columnaDerecha}>
          <Tarjeta className={estilos.tarjetaPanel}>
            <h2 className={estilos.tituloPanel}>Instrucciones</h2>
            <p className={estilos.texto}>
              {tarea.instrucciones ??
                "Esta tarea no tiene instrucciones cargadas."}
            </p>
            <p className={estilos.meta}>
              Asignada:{" "}
              {tarea.asignadaEn
                ? formatearFecha(tarea.asignadaEn)
                : "Sin fecha de asignación"}
            </p>
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaPanel}>
            <h2 className={estilos.tituloPanel}>Clasificación del reporte</h2>
            {nivel ? (
              <div className={estilos.filaChip}>
                <Clasificacion nivel={nivel} />
              </div>
            ) : (
              <p className={estilos.texto}>Sin clasificar</p>
            )}
            <p className={estilos.nota}>
              La clasificación orienta a la cuadrilla; no reemplaza la
              evaluación en el lugar.
            </p>
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaPanel}>
            <h2 className={estilos.tituloPanel}>Historial de estados</h2>
            {tarea.historial.length === 0 ? (
              <p className={estilos.texto}>
                Todavía no hay cambios de estado registrados.
              </p>
            ) : (
              <ul className={estilos.historial}>
                {tarea.historial.map((cambio) => (
                  <li key={cambio.id} className={estilos.historialFila}>
                    <span className={estilos.estadoGuardado}>
                      {formatearFecha(cambio.cambiadoEn)}
                    </span>
                    <span className={estilos.texto}>
                      {cambio.estadoAnterior
                        ? `${etiquetaEstado(cambio.estadoAnterior)} → ${etiquetaEstado(cambio.estadoNuevo)}`
                        : etiquetaEstado(cambio.estadoNuevo)}
                    </span>
                    {cambio.observacion ? (
                      <span className={estilos.nota}>{cambio.observacion}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>
      </div>

      <div className={estilos.pie}>
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no
          reemplaza a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    </>
  );
}
