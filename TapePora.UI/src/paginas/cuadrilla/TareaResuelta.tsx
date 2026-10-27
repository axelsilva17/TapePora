import { useParams } from "react-router-dom";

import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  ChipCorte,
  EsqueletoPagina,
  EstadoTarea,
  Tarjeta,
  UltimaActualizacion,
} from "../../componentes/ui";
import { useCargaSimulada } from "../../hooks/useCargaSimulada";
import { tareasDemo } from "../../datos/demostracion";
import estilos from "./TareaResuelta.module.css";

export function TareaResuelta() {
  const { id } = useParams<{ id: string }>();
  const cargando = useCargaSimulada();
  const tarea = tareasDemo.find((item) => item.id === id) ?? tareasDemo[0];

  const cierre = tarea.corte
    ? `Resuelto: ${tarea.finalizada} · Actualización enviada`
    : `Finalizada: ${tarea.finalizada}`;

  const origen = tarea.origen.startsWith("R-")
    ? `Reporte de origen ${tarea.origen} · 08 oct 2026`
    : `Origen: ${tarea.origen} · 08 oct 2026`;

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  return (
    <>
      <EncabezadoPagina titulo="Tarea resuelta" />

      <div className={estilos.grilla}>
        <Tarjeta className={estilos.tarjetaResumen}>
          <div className={estilos.filaPildora}>
            <EstadoTarea estado="Resuelto" />
          </div>

          <h2 className={estilos.tituloPrincipal}>Actualización confirmada</h2>

          <p className={estilos.texto}>
            El estado de {tarea.id} se guardó como Resuelto. El COE verá este
            avance en la próxima actualización.
          </p>

          <div className={estilos.separador} />

          <p className={estilos.identificador}>{tarea.id}</p>
          <h3 className={estilos.tituloTarea}>{tarea.descripcion}</h3>
          <p className={estilos.ubicacion}>{tarea.ubicacion}</p>
          <p className={estilos.asignacion}>
            {tarea.cuadrilla} · Marcos Sosa
          </p>
          <p className={estilos.meta}>{origen}</p>
          <p className={estilos.meta}>
            Asignada: {tarea.asignadaA} · En camino: {tarea.enCamino}
          </p>

          <p className={estilos.cierre}>{cierre}</p>

          <Boton anchoCompleto to="/cuadrilla/mis-tareas">
            Volver a mis tareas
          </Boton>
        </Tarjeta>

        <Tarjeta className={estilos.tarjetaCorte}>
          {tarea.corte ? (
            <>
              <h2 className={estilos.tituloPanel}>El corte sigue vigente</h2>
              <div className={estilos.filaPildora}>
                <ChipCorte>{tarea.corte} · Decisión del COE</ChipCorte>
              </div>
              <p className={estilos.texto}>
                Resolver la tarea no habilita la circulación. El COE debe revisar
                y actualizar el corte manualmente.
              </p>
            </>
          ) : (
            <>
              <h2 className={estilos.tituloPanel}>Sin cortes asociados</h2>
              <p className={estilos.texto}>
                La tarea no tiene un corte vigente asociado.
              </p>
            </>
          )}
        </Tarjeta>
      </div>

      <div className={estilos.pie}>
        <UltimaActualizacion texto="Última actualización: 15:10:05 · cada 10 s" />
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
          a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    </>
  );
}
