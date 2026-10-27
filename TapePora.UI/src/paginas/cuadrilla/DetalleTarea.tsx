import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  ChipCorte,
  Clasificacion,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  MapaIlustrativo,
  OpcionRadio,
  Tarjeta,
  UltimaActualizacion,
} from "../../componentes/ui";
import { useCargaSimulada } from "../../hooks/useCargaSimulada";
import type { EstadoTareaDemo } from "../../datos/demostracion";
import { tareasDemo } from "../../datos/demostracion";
import estilos from "./DetalleTarea.module.css";

const OPCIONES_AVANCE: { valor: EstadoTareaDemo; descripcion: string }[] = [
  { valor: "Libre", descripcion: "Tarea pendiente, sin iniciar traslado" },
  { valor: "En camino", descripcion: "La cuadrilla inició el traslado" },
  {
    valor: "Resuelto",
    descripcion: "Trabajo finalizado, informar al COE",
  },
];

export function DetalleTarea() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const tarea = tareasDemo.find((item) => item.id === id) ?? tareasDemo[0];
  const [avance, setAvance] = useState<EstadoTareaDemo>(tarea.estado);
  const cargando = useCargaSimulada();

  function guardar() {
    if (avance === "Resuelto") {
      navigate(`/cuadrilla/tareas/${tarea.id}/resuelta`);
    }
  }

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  return (
    <>
      <EncabezadoPagina titulo="Detalle de tarea" />

      <div className={estilos.grilla}>
        <div className={estilos.columnaIzquierda}>
          <Tarjeta className={estilos.tarjetaTarea}>
            <p className={estilos.identificador}>{tarea.id}</p>
            <div className={estilos.filaPildora}>
              <EstadoTarea estado={tarea.estado} />
            </div>
            <h2 className={estilos.tituloTarea}>{tarea.descripcion}</h2>
            <p className={estilos.ubicacion}>{tarea.ubicacion}</p>
            <p className={estilos.meta}>
              Asignada a {tarea.cuadrilla} · Marcos Sosa · {tarea.asignadaA}
            </p>

            <FotoReporte
              src="/recursos/figma/foto-reporte.png"
              alt="Foto ilustrativa del reporte"
            />

            <div className={estilos.filaClasificacion}>
              <Clasificacion nivel="No se puede pasar" />
              <span className={estilos.meta}>{tarea.origen} · IA</span>
            </div>
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaMapa}>
            <div className={estilos.mapa}>
              <MapaIlustrativo
                src="/recursos/figma/mapa-detalle.png"
                alt="Mapa ilustrativo de la tarea"
              />
            </div>
          </Tarjeta>

          <div className={estilos.acciones}>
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
            <h2 className={estilos.tituloPanel}>Cortes cercanos</h2>
            <div className={estilos.filaChip}>
              <ChipCorte>C-003 · Vigente</ChipCorte>
            </div>
            <p className={estilos.texto}>
              Av. Independencia y Chacabuco. Corte definido por el COE a las
              14:36.
            </p>
            <p className={estilos.nota}>
              El mapa muestra ubicaciones y cortes, no una ruta para llegar.
            </p>
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaPanel}>
            <h2 className={estilos.tituloPanel}>Instrucciones del COE</h2>
            <p className={estilos.texto}>{tarea.instrucciones}</p>
            <p className={estilos.autor}>Lucía Fernández · COE · 14:38</p>
          </Tarjeta>

          <Tarjeta className={estilos.tarjetaPanel}>
            <h2 className={estilos.tituloPanel}>Actualizar avance</h2>
            <p className={estilos.estadoGuardado}>
              Estado guardado a las {tarea.avance}: {tarea.estado}.
            </p>

            <fieldset className={estilos.grupoRadios}>
              <legend className={estilos.ocultoVisualmente}>
                Estado de avance de la tarea
              </legend>
              {OPCIONES_AVANCE.map((opcion) => (
                <OpcionRadio
                  key={opcion.valor}
                  nombre="avance"
                  valor={opcion.valor}
                  titulo={opcion.valor}
                  descripcion={opcion.descripcion}
                  seleccionado={avance === opcion.valor}
                  onCambio={() => setAvance(opcion.valor)}
                />
              ))}
            </fieldset>

            <Boton anchoCompleto onClick={guardar}>
              Guardar estado
            </Boton>

            <p className={estilos.nota}>
              Cambiar el estado no levanta el corte. Esa decisión corresponde al
              COE.
            </p>
          </Tarjeta>
        </div>
      </div>

      <div className={estilos.pie}>
        <UltimaActualizacion texto="Última actualización: 14:42:10 · cada 10 s" />
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
          a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    </>
  );
}
