import { ArrowLeft, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  nivelParaClasificacion,
  numeroReporte,
  obtenerReportePorId,
  ubicacionReporte,
  type Reporte,
} from "../api/reportes";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { ReporteWorkspacePanel } from "../componentes/reportes/ReporteWorkspacePanel";
import {
  BannerInfo,
  Boton,
  Clasificacion,
  EsqueletoPagina,
  FotoReporte,
  Tarjeta,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./DetalleReporte.module.css";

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

/** Nombre corto del seguimiento: qué pasa con la tarea del reporte. */
function seguimientoDe(reporte: Reporte): string {
  if (reporte.tareaEstado === "Resuelto") return "Resuelta";
  if (reporte.tareaEstado === "EnCamino") return "Cuadrilla en camino";
  if (reporte.tareaEstado === "Libre") return "Tarea asignada";
  if (reporte.estado === "Clasificado") return "Clasificada";
  return "Recibida";
}

export function DetalleReporte() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargandoReporte, setCargandoReporte] = useState(Boolean(id));

  useEffect(() => {
    if (!id) return;
    let activo = true;
    setCargandoReporte(true);

    obtenerReportePorId(id)
      .then((datos) => {
        if (activo) setReporte(datos);
      })
      .catch(() => {
        if (activo) setReporte(null);
      })
      .finally(() => {
        if (activo) setCargandoReporte(false);
      });

    return () => {
      activo = false;
    };
  }, [id]);

  if (useCargaSimulada() || cargandoReporte) {
    return <EsqueletoPagina variante="detalle" />;
  }

  if (!id || !reporte) {
    return (
      <div className={estilos.columna}>
        <EncabezadoPagina titulo="Detalle del reporte" />
        <Tarjeta className={estilos.vacio}>
          <p className={estilos.vacioTitulo}>No hay reporte disponible</p>
          <p className={estilos.vacioTexto}>
            No hay un reporte guardado con ese identificador o no se pudo
            cargar.
          </p>
          <Boton variante="secundario" to="/reportes">
            Volver a reportes
          </Boton>
        </Tarjeta>
      </div>
    );
  }

  const identificador = numeroReporte(reporte.numero);
  const nivel = nivelParaClasificacion(reporte.nivel);

  return (
    <div className={estilos.columna}>
      <EncabezadoPagina
        titulo={`Reporte ${identificador}`}
        descripcion="Todo lo que se sabe del reporte a la izquierda; las operaciones del COE a la derecha."
      />

      <div className={estilos.grilla}>
        <div className={estilos.principal}>
          <Tarjeta className={estilos.fichaRow}>
            <div className={estilos.fichaItem}>
              <span className={estilos.fichaLabel}>Clasificación actual</span>
              {nivel ? (
                <Clasificacion nivel={nivel} />
              ) : (
                <span className={estilos.fichaValor}>Sin clasificar</span>
              )}
            </div>
            <div className={estilos.fichaItem}>
              <span className={estilos.fichaLabel}>Estado</span>
              <span className={estilos.fichaValor}>{reporte.estado}</span>
            </div>
            <div className={estilos.fichaItem}>
              <span className={estilos.fichaLabel}>Seguimiento</span>
              <span className={estilos.fichaValor}>
                {seguimientoDe(reporte)}
              </span>
            </div>
            <div className={estilos.fichaItem}>
              <span className={estilos.fichaLabel}>Recibido</span>
              <span className={estilos.fichaValor}>
                {formatearFecha(reporte.createdAt)}
              </span>
            </div>
          </Tarjeta>

          <Tarjeta className={estilos.media}>
            <span className={estilos.fichaLabel}>Foto del reporte</span>
            {reporte.fotoUrl ? (
              <FotoReporte src={reporte.fotoUrl} alt="Foto del reporte" />
            ) : (
              <p className={estilos.sinFoto}>Sin foto disponible</p>
            )}
          </Tarjeta>

          <Tarjeta className={estilos.ubicacion}>
            <span className={estilos.fichaLabel}>Ubicación</span>
            <p className={estilos.valor}>{ubicacionReporte(reporte)}</p>
            <span className={estilos.fichaLabel}>Comentario del vecino</span>
            <p className={estilos.comentario}>
              {reporte.descripcion || "Sin comentario"}
            </p>
            <Boton
              variante="secundario"
              // llevo al mapa del COE ("/") diciéndole QUÉ reporte mostrar: /?reporte=<id>.
              // Antes iba a "/mapa", que es el mapa del INVITADO (sin reportes)
              to={`/?reporte=${reporte.id}`}
              icono={<MapPin size={14} />}
            >
              Ver en mapa
            </Boton>
          </Tarjeta>

          <BannerInfo titulo="Información orientativa, no de emergencia">
            La información es reportada por vecinos y clasificada con ayuda de
            una inteligencia artificial que puede equivocarse. TapePorãApp no
            reemplaza a Defensa Civil ni a los servicios de emergencia.
          </BannerInfo>
        </div>

        <div className={estilos.lateral}>
          <ReporteWorkspacePanel
            reporte={reporte}
            mostrarFicha={false}
            onCambiarReporte={setReporte}
            onCrearTarea={(reporteId, tarea) =>
              setReporte((actual) =>
                actual && actual.id === reporteId
                  ? { ...actual, tareaId: tarea.id, tareaEstado: tarea.estado }
                  : actual,
              )
            }
          />

          <Boton
            variante="secundario"
            anchoCompleto
            icono={<ArrowLeft size={14} />}
            onClick={() => navigate(-1)}
          >
            Volver
          </Boton>
        </div>
      </div>
    </div>
  );
}
