import { Ban, ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  codigoReporte,
  datosTareaDesdeReporte,
  nivelParaClasificacion,
  obtenerReportePorId,
  ubicacionReporte,
  type Reporte,
} from "../api/reportes";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  AreaTexto,
  BannerInfo,
  Boton,
  Campo,
  Clasificacion,
  EsqueletoPagina,
  FotoReporte,
  OpcionRadio,
  Tarjeta,
  type ClasificacionValor,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./RevisarReporte.module.css";

type OpcionPropuesta = {
  valor: ClasificacionValor;
  descripcion: string;
};

const opcionesPropuesta: OpcionPropuesta[] = [
  {
    valor: "Se puede pasar",
    descripcion: "Vía despejada, sin obstáculos para el tránsito.",
  },
  {
    valor: "Precaución",
    descripcion: "Se puede avanzar con cuidado; puede haber agua o residuos.",
  },
  {
    valor: "No se puede pasar",
    descripcion: "Corte total: la vía no es transitable.",
  },
];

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

export function RevisarReporte() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const identificador = id ? codigoReporte(id) : "";
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargandoReporte, setCargandoReporte] = useState(Boolean(id));
  const [publicada, setPublicada] = useState<ClasificacionValor | null>(null);
  const [propuesta, setPropuesta] = useState<ClasificacionValor | null>(null);
  const [guardada, setGuardada] = useState(false);

  useEffect(() => {
    if (!id) return;
    let activo = true;
    setCargandoReporte(true);

    obtenerReportePorId(id)
      .then((datos) => {
        if (!activo) return;
        setReporte(datos);
        const nivel = nivelParaClasificacion(datos.nivel);
        if (nivel) {
          setPublicada(nivel);
          setPropuesta(nivel);
        }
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

  const cargando = useCargaSimulada() || cargandoReporte;

  const hayCambios = !guardada || propuesta !== publicada;

  function guardar() {
    if (!propuesta) return;
    setPublicada(propuesta);
    setGuardada(true);
  }

  function descartar() {
    setPropuesta(publicada);
    setGuardada(false);
  }

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  if (!id || !reporte) {
    return (
      <>
        <div className={estilos.encabezado}>
          <EncabezadoPagina
            titulo="Revisar reporte"
            descripcion="Contrasta la foto y el comentario de un reporte guardado."
          />
        </div>
        <Tarjeta className={estilos.vacio}>
          <p className={estilos.vacioTitulo}>No hay reporte disponible</p>
          <p className={estilos.vacioTexto}>
            No hay un reporte guardado para revisar o no se pudo cargar.
          </p>
          <Boton variante="secundario" to="/reportes">
            Volver a reportes
          </Boton>
        </Tarjeta>
      </>
    );
  }

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo={`Revisar reporte ${identificador}`}
          descripcion="Contrasta la foto y el comentario. La propuesta de corrección es solo local."
        />
      </div>

      <div className={estilos.grilla}>
        <div className={estilos.columnaIzquierda}>
          <Tarjeta className={estilos.reporte}>
            <div className={estilos.cabeceraReporte}>
              <h2 className={estilos.tituloReporte}>
                {ubicacionReporte(reporte)}
              </h2>
              <span className={estilos.pastillaId}>{identificador}</span>
            </div>

            {reporte.fotoUrl ? (
              <FotoReporte src={reporte.fotoUrl} alt="Foto del reporte" />
            ) : (
              <p className={estilos.sinFoto}>Sin foto disponible</p>
            )}

            <p className={estilos.meta}>{formatearFecha(reporte.createdAt)}</p>

            <div className={estilos.comentario}>
              <p className={estilos.etiquetaComentario}>Comentario original</p>
              <p className={estilos.textoComentario}>
                {reporte.descripcion || "Sin comentario"}
              </p>
            </div>
          </Tarjeta>
        </div>

        <div className={estilos.columnaDerecha}>
          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Clasificación publicada</h2>

            {publicada ? (
              <Clasificacion nivel={publicada} />
            ) : (
              <span className={estilos.sinClasificar}>Sin clasificar</span>
            )}

            <p className={estilos.textoAyuda}>
              Reporte recibido el {formatearFecha(reporte.createdAt)}.
            </p>

            <div className={estilos.separador} />

            <div className={estilos.filaTitulo}>
              <h3 className={estilos.subtitulo}>Propuesta de corrección</h3>
              <span className={estilos.pastillaEstado} aria-live="polite">
                {hayCambios ? "Sin guardar" : "Guardada"}
              </span>
            </div>

            <fieldset className={estilos.grupoRadios}>
              <legend className={estilos.ocultoVisualmente}>
                Nivel de clasificación propuesto
              </legend>
              {opcionesPropuesta.map((opcion) => (
                <OpcionRadio
                  key={opcion.valor}
                  nombre="clasificacion"
                  valor={opcion.valor}
                  titulo={opcion.valor}
                  descripcion={opcion.descripcion}
                  seleccionado={propuesta === opcion.valor}
                  onCambio={() => setPropuesta(opcion.valor)}
                />
              ))}
            </fieldset>

            <Campo
              etiqueta="Motivo de corrección (opcional)"
              htmlFor="motivo-correccion"
            >
              <AreaTexto
                id="motivo-correccion"
                placeholder="Escribí el motivo de la corrección"
              />
            </Campo>

            <p className={estilos.nota}>
              Guardar actualiza solo esta pantalla: el registro en el servidor
              todavía no está conectado.
            </p>

            <Boton anchoCompleto onClick={guardar}>
              Guardar corrección
            </Boton>

            <Boton variante="secundario" anchoCompleto onClick={descartar}>
              Descartar propuesta
            </Boton>
          </Tarjeta>

          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Acciones operativas</h2>

            <p className={estilos.textoAyuda}>
              Independientes de la clasificación. No se ejecutan al cambiar el
              selector.
            </p>

            <Boton
              variante="secundario"
              anchoCompleto
              to="/zonas-cortadas"
              icono={<Ban size={14} />}
            >
              Marcar zona cortada
            </Boton>

            <Boton
              variante="secundario"
              anchoCompleto
              onClick={() =>
                navigate("/tareas/nueva", {
                  state: datosTareaDesdeReporte(reporte),
                })
              }
              icono={<ClipboardList size={14} />}
            >
              Crear tarea desde {identificador}
            </Boton>
          </Tarjeta>
        </div>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
