import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  ChipCorte,
  ChipFiltro,
  Entrada,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  MapaIlustrativo,
  Tarjeta,
  UltimaActualizacion,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import {
  cuadrillasDemo,
  tareasDemo,
  type EstadoTareaDemo,
} from "../datos/demostracion";
import estilos from "./Tareas.module.css";

type FiltroEstado = "Todas" | EstadoTareaDemo;
type FiltroCuadrilla =
  | "Todas"
  | "Cuadrilla 1"
  | "Cuadrilla 2"
  | "Cuadrilla 3"
  | "Sin asignar";

const filtrosEstado: { valor: FiltroEstado; cantidad: number }[] = (
  ["Todas", "Libre", "En camino", "Resuelto"] as FiltroEstado[]
).map((valor) => ({
  valor,
  cantidad:
    valor === "Todas"
      ? tareasDemo.length
      : tareasDemo.filter((tarea) => tarea.estado === valor).length,
}));

export function Tareas() {
  const [estadoActivo, setEstadoActivo] = useState<FiltroEstado>("Todas");
  const [cuadrillaActiva, setCuadrillaActiva] =
    useState<FiltroCuadrilla>("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [idSeleccionada, setIdSeleccionada] = useState("T-012");
  const cargando = useCargaSimulada();

  const tareasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return tareasDemo.filter((tarea) => {
      const coincideEstado =
        estadoActivo === "Todas" || tarea.estado === estadoActivo;
      const coincideCuadrilla =
        cuadrillaActiva === "Todas" ||
        (cuadrillaActiva === "Sin asignar"
          ? tarea.cuadrilla === null
          : tarea.cuadrilla === cuadrillaActiva);
      const coincideBusqueda =
        termino.length === 0 ||
        tarea.id.toLowerCase().includes(termino) ||
        tarea.descripcion.toLowerCase().includes(termino) ||
        tarea.ubicacion.toLowerCase().includes(termino);

      return coincideEstado && coincideCuadrilla && coincideBusqueda;
    });
  }, [busqueda, cuadrillaActiva, estadoActivo]);

  const tarea =
    tareasDemo.find((candidata) => candidata.id === idSeleccionada) ??
    tareasDemo[0];

  const responsable =
    cuadrillasDemo.find((cuadrilla) => cuadrilla.id === tarea.cuadrilla)
      ?.responsable ?? "Sin responsable";

  const metaAsignacion =
    tarea.asignadaA === "Sin asignar"
      ? `Origen ${tarea.origen} · Sin asignación manual`
      : `Origen ${tarea.origen} · Asignación manual a las ${tarea.asignadaA}`;

  if (cargando) return <EsqueletoPagina variante="tabla" panel />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina titulo="Tareas y cuadrillas" />
        <UltimaActualizacion texto="Última actualización: 14:42:05 · cada 10 s" />
      </div>

      <div className={estilos.grilla}>
        <div className={estilos.columna}>
          <Tarjeta>
            <div className={estilos.cabeceraTarjeta}>
              <h2 className={estilos.tituloTarjeta}>Tareas</h2>
              <Boton icono={<Plus size={14} />} to="/tareas/nueva">
                Crear tarea
              </Boton>
            </div>

            <div className={estilos.filtros}>
              {filtrosEstado.map(({ valor, cantidad }) => (
                <ChipFiltro
                  key={valor}
                  activo={estadoActivo === valor}
                  onClick={() => setEstadoActivo(valor)}
                >
                  {valor} · {cantidad}
                </ChipFiltro>
              ))}
            </div>

            <div className={estilos.controles}>
              <Entrada
                className={estilos.buscador}
                type="search"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Buscar por tarea o calle..."
                aria-label="Buscar tarea por descripción o calle"
              />
              <select
                className={estilos.selectorCuadrilla}
                value={cuadrillaActiva}
                onChange={(evento) =>
                  setCuadrillaActiva(evento.target.value as FiltroCuadrilla)
                }
                aria-label="Filtrar por cuadrilla"
              >
                <option value="Todas">Cuadrilla: todas</option>
                <option value="Cuadrilla 1">Cuadrilla 1</option>
                <option value="Cuadrilla 2">Cuadrilla 2</option>
                <option value="Cuadrilla 3">Cuadrilla 3</option>
                <option value="Sin asignar">Sin asignar</option>
              </select>
            </div>

            <div className={estilos.contenedorTabla}>
              <table
                className={estilos.tabla}
                aria-label="Tareas y cuadrillas"
              >
                <caption className={estilos.ocultoVisualmente}>
                  Tareas del COE con su ubicación, cuadrilla asignada y estado
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={estilos.colTarea}>
                      Tarea
                    </th>
                    <th scope="col">Ubicación</th>
                    <th scope="col" className={estilos.colCuadrilla}>
                      Cuadrilla
                    </th>
                    <th scope="col" className={estilos.colEstado}>
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tareasVisibles.map((fila) => {
                    const seleccionada = fila.id === tarea.id;

                    return (
                      <tr
                        key={fila.id}
                        className={
                          seleccionada
                            ? `${estilos.fila} ${estilos.filaSeleccionada}`
                            : estilos.fila
                        }
                        tabIndex={0}
                        aria-selected={seleccionada}
                        onClick={() => setIdSeleccionada(fila.id)}
                        onKeyDown={(evento) => {
                          if (evento.key === "Enter" || evento.key === " ") {
                            evento.preventDefault();
                            setIdSeleccionada(fila.id);
                          }
                        }}
                      >
                        <td className={estilos.celdaTarea}>{fila.id}</td>
                        <td>{fila.ubicacion}</td>
                        <td>{fila.cuadrilla ?? "Sin asignar"}</td>
                        <td>
                          <EstadoTarea estado={fila.estado} />
                        </td>
                      </tr>
                    );
                  })}
                  {tareasVisibles.length === 0 ? (
                    <tr className={estilos.filaVacia}>
                      <td colSpan={4}>
                        No hay tareas que coincidan con los filtros elegidos.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <p className={estilos.pieTabla}>
              8 tareas de demostración · 6 abiertas y 2 resueltas
            </p>
          </Tarjeta>

          <Tarjeta>
            <h2 className={estilos.tituloTarjeta}>Cuadrillas y tarea actual</h2>
            <ul className={estilos.listaCuadrillas}>
              {cuadrillasDemo.map((cuadrilla) => (
                <li key={cuadrilla.id} className={estilos.cuadrilla}>
                  <div className={estilos.cuadrillaTexto}>
                    <p className={estilos.cuadrillaNombre}>
                      {cuadrilla.id} · {cuadrilla.responsable}
                    </p>
                    <p className={estilos.cuadrillaDetalle}>
                      {cuadrilla.tarea} · {cuadrilla.ubicacion}
                    </p>
                  </div>
                  <EstadoTarea estado={cuadrilla.estado} />
                </li>
              ))}
            </ul>
          </Tarjeta>
        </div>

        <Tarjeta className={estilos.detalle}>
          <div className={estilos.cabeceraDetalle}>
            <h2 className={estilos.tituloDetalle}>Detalle {tarea.id}</h2>
            <EstadoTarea estado={tarea.estado} />
          </div>

          <h3 className={estilos.descripcionTarea}>{tarea.descripcion}</h3>
          <p className={estilos.ubicacion}>{tarea.ubicacion}</p>
          <p className={estilos.meta}>{metaAsignacion}</p>

          <div className={estilos.bloqueSeparado}>
            <p className={estilos.asignacion}>
              {tarea.cuadrilla ?? "Sin asignar"} · {responsable}
            </p>
            <p className={estilos.avance}>
              Avance informado: {tarea.estado} · {tarea.avance}. La tarea estaba
              Libre al asignarse.
            </p>
          </div>

          <div className={estilos.medios}>
            <FotoReporte
              src="/recursos/figma/foto-reporte.png"
              alt="Foto ilustrativa del reporte"
            />
            <MapaIlustrativo
              src="/recursos/figma/mapa-gestion.png"
              alt="Mapa ilustrativo de Corrientes"
            />
          </div>

          {tarea.corte ? (
            <ChipCorte>{tarea.corte} · Corte vigente</ChipCorte>
          ) : null}

          <p className={estilos.instrucciones}>{tarea.instrucciones}</p>

          <div className={estilos.acciones}>
            {tarea.origen.startsWith("R-") ? (
              <Boton
                variante="secundario"
                to={`/reportes/${tarea.origen}/revisar`}
                anchoCompleto
              >
                Ver reporte {tarea.origen}
              </Boton>
            ) : null}
            <Boton variante="secundario" to="/tareas/nueva" anchoCompleto>
              Editar asignación manual
            </Boton>
          </div>
        </Tarjeta>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
