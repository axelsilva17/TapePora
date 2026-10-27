import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  ChipCorte,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  Tarjeta,
  UltimaActualizacion,
} from "../../componentes/ui";
import { useCargaSimulada } from "../../hooks/useCargaSimulada";
import estilos from "./MisTareas.module.css";

export function MisTareas() {
  const cargando = useCargaSimulada();

  if (cargando) return <EsqueletoPagina variante="tarjetas" />;

  return (
    <>
      <EncabezadoPagina titulo="Mis tareas" />

      <Tarjeta className={estilos.tarjetaCuadrilla}>
        <h2 className={estilos.tituloCuadrilla}>Cuadrilla 2</h2>
        <p className={estilos.responsable}>Marcos Sosa · Responsable</p>
        <div className={estilos.filaPildora}>
          <EstadoTarea estado="Libre" />
        </div>
        <p className={estilos.descripcionCuadrilla}>
          Una tarea pendiente asignada por el COE. El estado Libre indica que
          todavía no comenzó el traslado.
        </p>
      </Tarjeta>

      <div className={estilos.grilla}>
        <section
          className={estilos.columna}
          aria-labelledby="titulo-pendientes"
        >
          <h2 className={estilos.tituloColumna} id="titulo-pendientes">
            Pendientes · 1 tarea
          </h2>

          <Tarjeta className={estilos.tarjetaTarea}>
            <p className={estilos.identificador}>T-012</p>
            <div className={estilos.filaPildora}>
              <EstadoTarea estado="Libre" />
            </div>
            <h3 className={estilos.tituloTarea}>
              Verificar anegamiento y despejar la esquina
            </h3>
            <p className={estilos.ubicacion}>
              Av. Independencia y Chacabuco
            </p>
            <p className={estilos.meta}>
              Asignada por Lucía Fernández · 14:38 · R-024
            </p>
            <FotoReporte
              src="/recursos/figma/foto-reporte.png"
              alt="Foto ilustrativa del reporte"
            />
            <div className={estilos.filaChip}>
              <ChipCorte>Corte cercano: C-003 · Decisión COE</ChipCorte>
            </div>
            <Boton anchoCompleto to="/cuadrilla/tareas/T-012">
              Ver detalle de la tarea
            </Boton>
          </Tarjeta>
        </section>

        <section className={estilos.columna} aria-labelledby="titulo-resueltas">
          <h2 className={estilos.tituloColumna} id="titulo-resueltas">
            Resueltas · 1 tarea
          </h2>

          <Tarjeta className={estilos.tarjetaTarea}>
            <p className={estilos.identificador}>T-006</p>
            <div className={estilos.filaPildora}>
              <EstadoTarea estado="Resuelto" />
            </div>
            <h3 className={estilos.tituloTarea}>
              Retirar residuos del desagüe
            </h3>
            <p className={estilos.ubicacion}>Chacabuco 960, Corrientes</p>
            <p className={estilos.meta}>
              Finalizada a las 13:50 · Cuadrilla 2
            </p>
            <Boton
              variante="secundario"
              anchoCompleto
              to="/cuadrilla/tareas/T-006/resuelta"
            >
              Consultar resumen
            </Boton>
          </Tarjeta>
        </section>
      </div>

      <div className={estilos.pie}>
        <UltimaActualizacion texto="Última actualización: 14:38:10 · cada 10 s" />
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
          a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    </>
  );
}
