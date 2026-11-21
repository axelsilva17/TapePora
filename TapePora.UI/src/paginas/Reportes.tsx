import { Camera } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { obtenerCantidadVecinos } from "../api/usuarios";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  Boton,
  Clasificacion,
  EsqueletoPagina,
  Tarjeta,
  UltimaActualizacion,
} from "../componentes/ui";
import {
  reportesCoeDemo,
  type EstadoReporteCoeDemo,
  type NivelCallesDemo,
} from "../datos/demostracion";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./Reportes.module.css";

type FiltroClasificacion = "Todos" | NivelCallesDemo;
type FiltroEstado = "Todos" | EstadoReporteCoeDemo;

const opcionesClasificacion: FiltroClasificacion[] = [
  "Todos",
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

const opcionesEstado: FiltroEstado[] = [
  "Todos",
  "Pendiente de clasificar",
  "Clasificado",
  "Corregido por operador",
];

export function Reportes() {
  const [clasificacionActiva, setClasificacionActiva] =
    useState<FiltroClasificacion>("Todos");
  const [estadoActivo, setEstadoActivo] = useState<FiltroEstado>("Todos");
  const [idSeleccionado, setIdSeleccionado] = useState("R-01");
  const [cantidadVecinos, setCantidadVecinos] = useState<number | null>(null);
  const cargando = useCargaSimulada();

  useEffect(() => {
    let activo = true;

    obtenerCantidadVecinos()
      .then((cantidad) => {
        if (activo) setCantidadVecinos(cantidad);
      })
      .catch(() => {
        // Sin datos: se muestra el marcador de posición.
      });

    return () => {
      activo = false;
    };
  }, []);

  const reportesVisibles = useMemo(
    () =>
      reportesCoeDemo.filter((reporte) => {
        const coincideClasificacion =
          clasificacionActiva === "Todos" ||
          reporte.nivel === clasificacionActiva;
        const coincideEstado =
          estadoActivo === "Todos" || reporte.estado === estadoActivo;

        return coincideClasificacion && coincideEstado;
      }),
    [clasificacionActiva, estadoActivo],
  );

  const resumen = useMemo(
    () => ({
      total: reportesCoeDemo.length,
      pendientes: reportesCoeDemo.filter(
        (reporte) => reporte.estado === "Pendiente de clasificar",
      ).length,
      sePuedePasar: reportesCoeDemo.filter((reporte) => reporte.nivel === "Se puede pasar").length,
      precaucion: reportesCoeDemo.filter((reporte) => reporte.nivel === "Precaución").length,
    }),
    [],
  );

  if (cargando) return <EsqueletoPagina variante="tabla" panel />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Reportes"
          descripcion="Foto, ubicación y clasificación por reporte. Filtrá por clasificación y estado para priorizar la carga del equipo."
        />
        <UltimaActualizacion texto="Última actualización: 14:35:05 · cada 10 s" />
        <div className={estilos.acciones}>
          <Boton variante="secundario" to="/reportes/mis">
            Mis reportes
          </Boton>
        </div>
      </div>

      <div className={estilos.grilla}>
        <Tarjeta className={estilos.tablaCard}>
          <div className={estilos.filtros}>
            <div className={estilos.filtro}>
              <label htmlFor="filtro-clasificacion">Clasificación</label>
              <select
                id="filtro-clasificacion"
                value={clasificacionActiva}
                onChange={(evento) =>
                  setClasificacionActiva(evento.target.value as FiltroClasificacion)
                }
              >
                {opcionesClasificacion.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>

            <div className={estilos.filtro}>
              <label htmlFor="filtro-estado">Estado</label>
              <select
                id="filtro-estado"
                value={estadoActivo}
                onChange={(evento) =>
                  setEstadoActivo(evento.target.value as FiltroEstado)
                }
              >
                {opcionesEstado.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={estilos.contenedorTabla}>
            <table className={estilos.tabla} aria-label="Lista de reportes del COE">
              <caption className={estilos.ocultoVisualmente}>
                Reportes recibidos, filtrables por clasificación y estado
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={estilos.colFoto}>
                    Foto
                  </th>
                  <th scope="col">Dirección</th>
                  <th scope="col" className={estilos.colClasificacion}>
                    Clasificación
                  </th>
                  <th scope="col" className={estilos.colFecha}>
                    Fecha
                  </th>
                  <th scope="col" className={estilos.colEstado}>
                    Estado
                  </th>
                  <th scope="col" className={estilos.colAcciones}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {reportesVisibles.map((reporte) => {
                  const seleccionado = reporte.id === idSeleccionado;

                  return (
                    <tr
                      key={reporte.id}
                      className={
                        seleccionado
                          ? `${estilos.fila} ${estilos.filaSeleccionada}`
                          : estilos.fila
                      }
                      tabIndex={0}
                      aria-selected={seleccionado}
                      onClick={() => setIdSeleccionado(reporte.id)}
                      onKeyDown={(evento) => {
                        if (evento.key === "Enter" || evento.key === " ") {
                          evento.preventDefault();
                          setIdSeleccionado(reporte.id);
                        }
                      }}
                    >
                      <td
                        className={estilos.foto}
                        aria-label={`Foto del reporte ${reporte.id}`}
                      >
                        <Camera className={estilos.iconoFoto} aria-hidden="true" />
                      </td>
                      <td>{reporte.direccion}</td>
                      <td>
                        <Clasificacion nivel={reporte.nivel} />
                      </td>
                      <td>{reporte.fecha}</td>
                      <td>
                        <span className={estilos.estado}>{reporte.estado}</span>
                      </td>
                      <td className={estilos.acciones}>
                        <Link
                          className={estilos.accion}
                          to={`/reportes/${reporte.id}`}
                          aria-label={`Ver detalle del reporte ${reporte.id}`}
                        >
                          Ver
                        </Link>
                        <Link
                          className={`${estilos.accion} ${estilos.accionCorregir}`}
                          to={`/reportes/${reporte.id}/revisar`}
                          aria-label={`Corregir clasificación del reporte ${reporte.id}`}
                        >
                          Corregir
                        </Link>
                        <Link
                          className={estilos.accion}
                          to="/tareas/nueva"
                          aria-label={`Crear tarea a partir del reporte ${reporte.id}`}
                        >
                          Tarea
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {reportesVisibles.length === 0 ? (
                  <tr className={estilos.filaVacia}>
                    <td colSpan={6}>
                      No hay reportes que coincidan con los filtros elegidos.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <p className={estilos.pieTabla}>
            {reportesCoeDemo.length} reportes de demostración ·{" "}
            {resumen.pendientes} pendientes de clasificar
          </p>
        </Tarjeta>

        <Tarjeta className={estilos.panel}>
          <h2 className={estilos.tituloPanel}>Resumen</h2>
          <dl className={estilos.resumenLista}>
            <div className={estilos.resumenItem}>
              <dt className={estilos.resumenLabel}>Total reportes</dt>
              <dd className={estilos.resumenValor}>{resumen.total}</dd>
            </div>
            <div className={estilos.resumenItem}>
              <dt className={estilos.resumenLabel}>Pendientes</dt>
              <dd className={estilos.resumenValor}>{resumen.pendientes}</dd>
            </div>
            <div className={estilos.resumenItem}>
              <dt className={estilos.resumenLabel}>Se puede pasar</dt>
              <dd className={estilos.resumenValor}>{resumen.sePuedePasar}</dd>
            </div>
            <div className={estilos.resumenItem}>
              <dt className={estilos.resumenLabel}>Precaución</dt>
              <dd className={estilos.resumenValor}>{resumen.precaucion}</dd>
            </div>
            <div className={estilos.resumenItem}>
              <dt className={estilos.resumenLabel}>Vecinos registrados</dt>
              <dd className={estilos.resumenValor}>{cantidadVecinos ?? "—"}</dd>
            </div>
          </dl>

          <p className={estilos.seleccion}>
            Seleccionado: <strong>{idSeleccionado}</strong>
          </p>

          <Boton anchoCompleto to="/tareas/nueva">
            Crear tarea para el reporte seleccionado
          </Boton>
        </Tarjeta>
      </div>
    </>
  );
}
