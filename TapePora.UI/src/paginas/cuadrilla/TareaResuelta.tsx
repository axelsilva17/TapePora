import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  numeroReporte,
  obtenerReportePorId,
  ubicacionReporte,
  type Reporte,
} from "../../api/reportes";
import {
  obtenerTareaPorId,
  type TareaDto,
} from "../../api/tareas";
import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  MapaZonaReporte,
  Tarjeta,
} from "../../componentes/ui";
import estilos from "./TareaResuelta.module.css";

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

export function TareaResuelta() {
  const { id } = useParams<{ id: string }>();
  const [tarea, setTarea] = useState<TareaDto | null>(null);
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [errorReporte, setErrorReporte] = useState<string | null>(null);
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

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  if (error || !tarea) {
    return (
      <>
        <EncabezadoPagina titulo="Tarea resuelta" />
        <Tarjeta className={estilos.tarjetaResumen}>
          <p className={estilos.vacioTitulo}>
            No se pudo cargar la tarea resuelta
          </p>
          <p className={estilos.texto}>
            {error ?? "No hay una tarea con ese identificador."}
          </p>
          <Boton onClick={() => setIntento((valor) => valor + 1)}>
            Reintentar
          </Boton>
          <Boton
            variante="secundario"
            anchoCompleto
            to="/cuadrilla/mis-tareas"
          >
            Volver a mis tareas
          </Boton>
        </Tarjeta>
      </>
    );
  }

  if (tarea.estado !== "Resuelto") {
    return (
      <>
        <EncabezadoPagina titulo="Tarea resuelta" />
        <Tarjeta className={estilos.tarjetaResumen}>
          <p className={estilos.vacioTitulo}>Esta tarea todavía no está resuelta</p>
          <p className={estilos.texto}>
            El resumen de cierre se muestra cuando la cuadrilla marca la tarea
            como resuelta.
          </p>
          <Boton
            anchoCompleto
            to={`/cuadrilla/tareas/${id ?? tarea.id}`}
          >
            Ver detalle de la tarea
          </Boton>
        </Tarjeta>
      </>
    );
  }

  const cierre = [...tarea.historial]
    .reverse()
    .find((cambio) => cambio.estadoNuevo === "Resuelto");
  const fechaResolucion = cierre
    ? formatearFecha(cierre.cambiadoEn)
    : "Sin fecha registrada";

  return (
    <>
      <EncabezadoPagina titulo="Tarea resuelta" />

      <div className={estilos.grilla}>
        <Tarjeta className={estilos.tarjetaResumen}>
          <div className={estilos.filaPildora}>
            <EstadoTarea estado="Resuelto" />
          </div>
          <h2 className={estilos.tituloPrincipal}>Tarea completada</h2>
          <p className={estilos.texto}>
            La cuadrilla registró la resolución de la tarea.
          </p>

          <div className={estilos.separador} />

          <p className={estilos.identificador}>
            {numeroReporte(tarea.reporteNumero)}
          </p>
          <h3 className={estilos.tituloTarea}>{tarea.descripcion}</h3>
          <p className={estilos.ubicacion}>
            {reporte ? ubicacionReporte(reporte) : "Ubicación no disponible"}
          </p>
          {tarea.cuadrillaNombre ? (
            <p className={estilos.asignacion}>
              Cuadrilla: {tarea.cuadrillaNombre}
            </p>
          ) : null}
          {tarea.instrucciones ? (
            <p className={estilos.meta}>Instrucciones: {tarea.instrucciones}</p>
          ) : null}
          <p className={estilos.meta}>
            Creada: {formatearFecha(tarea.createdAt)}
          </p>
          <p className={estilos.cierre}>Resuelta: {fechaResolucion}</p>

          <Boton anchoCompleto to="/cuadrilla/mis-tareas">
            Volver a mis tareas
          </Boton>
        </Tarjeta>

        <Tarjeta className={estilos.tarjetaCorte}>
          <h2 className={estilos.tituloPanel}>Reporte de origen</h2>
          {errorReporte ? (
            <p className={estilos.vacioTitulo}>{errorReporte}</p>
          ) : reporte ? (
            <div className={estilos.medios}>
              {reporte.fotoUrl ? (
                <FotoReporte
                  src={reporte.fotoUrl}
                  alt="Foto del reporte de origen"
                />
              ) : (
                <p className={estilos.meta}>Sin foto disponible</p>
              )}
              <MapaZonaReporte
                lat={reporte.lat}
                lng={reporte.lng}
                etiqueta={numeroReporte(reporte.numero)}
              />
            </div>
          ) : (
            <p className={estilos.meta}>Cargando datos del reporte…</p>
          )}
          <Boton
            variante="secundario"
            anchoCompleto
            to={`/cuadrilla/tareas/${id ?? tarea.id}`}
          >
            Ver detalle de la tarea
          </Boton>
        </Tarjeta>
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
