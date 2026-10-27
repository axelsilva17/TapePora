import { Ban, ClipboardList } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  AreaTexto,
  BannerInfo,
  Boton,
  Campo,
  Clasificacion,
  EsqueletoPagina,
  FotoReporte,
  MapaIlustrativo,
  OpcionRadio,
  Tarjeta,
  UltimaActualizacion,
  type ClasificacionValor,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./RevisarReporte.module.css";

type OpcionPropuesta = {
  valor: ClasificacionValor;
  descripcion?: string;
};

const opcionesPropuesta: OpcionPropuesta[] = [
  { valor: "Se puede pasar" },
  {
    valor: "Precaución",
    descripcion: "Propuesta de edición, no publicada",
  },
  { valor: "No se puede pasar" },
];

const COMENTARIO =
  "“Hay agua acumulada en toda la esquina. No se distingue el cordón de la vereda.”";

export function RevisarReporte() {
  const { id } = useParams<{ id: string }>();
  const identificador = id ?? "R-024";

  const [publicada, setPublicada] =
    useState<ClasificacionValor>("No se puede pasar");
  const [propuesta, setPropuesta] = useState<ClasificacionValor>("Precaución");
  const [guardada, setGuardada] = useState(false);
  const cargando = useCargaSimulada();

  const hayCambios = !guardada || propuesta !== publicada;

  function guardar() {
    setPublicada(propuesta);
    setGuardada(true);
  }

  function descartar() {
    setPropuesta(publicada);
    setGuardada(false);
  }

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo={`Revisar reporte ${identificador}`}
          descripcion="Contrasta la foto y el comentario. La clasificación publicada solo cambia al guardar."
        />
        <UltimaActualizacion texto="Última actualización: 14:35:05 · cada 10 s" />
      </div>

      <div className={estilos.grilla}>
        <div className={estilos.columnaIzquierda}>
          <Tarjeta className={estilos.reporte}>
            <div className={estilos.cabeceraReporte}>
              <h2 className={estilos.tituloReporte}>
                Av. Independencia y Chacabuco
              </h2>
              <span className={estilos.pastillaId}>{identificador}</span>
            </div>

            <FotoReporte
              src="/recursos/figma/foto-reporte.png"
              alt="Foto ilustrativa del reporte"
            />

            <p className={estilos.meta}>
              08 oct 2026 · 14:32 · Enviado por vecino
            </p>

            <div className={estilos.comentario}>
              <p className={estilos.etiquetaComentario}>Comentario original</p>
              <p className={estilos.textoComentario}>{COMENTARIO}</p>
            </div>
          </Tarjeta>

          <Tarjeta className={estilos.ubicacion}>
            <h3 className={estilos.subtitulo}>Ubicación reportada</h3>
            <MapaIlustrativo
              src="/recursos/figma/mapa-revisar.png"
              alt="Mapa ilustrativo con la ubicación reportada"
            />
            <p className={estilos.caption}>
              Pin del vecino · Corrientes, Argentina · Mapa ilustrativo
            </p>
          </Tarjeta>
        </div>

        <div className={estilos.columnaDerecha}>
          <Tarjeta className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Clasificación publicada</h2>

            <Clasificacion nivel={publicada} />

            <p className={estilos.textoAyuda}>
              {guardada
                ? "Fuente: COE · 14:35. Corrección guardada."
                : "Fuente: IA · 14:32. Aún no hay una corrección guardada."}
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
                defaultValue="Revisar en campo antes de confirmar la clasificación."
              />
            </Campo>

            <p className={estilos.nota}>
              Guardar reemplaza la clasificación publicada e identifica la
              revisión como realizada por COE.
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
              to="/tareas/nueva"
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
