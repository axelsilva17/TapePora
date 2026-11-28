import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  codigoReporte,
  datosTareaDesdeReporte,
  obtenerReportes,
  ubicacionReporte,
  type Reporte,
} from "../api/reportes";
import { obtenerCantidadVecinos } from "../api/usuarios";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  Boton,
  Clasificacion,
  EsqueletoPagina,
  Tarjeta,
  type ClasificacionValor,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./Reportes.module.css";

// El backend devuelve el enum en PascalCase; la UI muestra las etiquetas en español.
const mapaNivel: Record<string, string> = {
  SinClasificar: "Sin clasificar",
  SePuedePasar: "Se puede pasar",
  Precaucion: "Precaución",
  NoSePuedePasar: "No se puede pasar",
};

function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type FiltroClasificacion = "Todos" | "Sin clasificar" | ClasificacionValor;
type FiltroEstado = "Todos" | "Pendiente" | "Clasificado" | "Error";

const opcionesClasificacion: FiltroClasificacion[] = [
  "Todos",
  "Sin clasificar",
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

const opcionesEstado: FiltroEstado[] = [
  "Todos",
  "Pendiente",
  "Clasificado",
  "Error",
];

export function Reportes() {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [clasificacionActiva, setClasificacionActiva] =
    useState<FiltroClasificacion>("Todos");
  const [estadoActivo, setEstadoActivo] = useState<FiltroEstado>("Todos");
  const [idSeleccionado, setIdSeleccionado] = useState<string | null>(null);
  const [cantidadVecinos, setCantidadVecinos] = useState<number | null>(null);
  const cargando = useCargaSimulada();

  useEffect(() => {
    let activo = true;

    obtenerReportes()
      .then((lista) => {
        if (activo) setReportes(lista);
      })
      .catch(() => {
        // Sin datos: se muestra la tabla vacía y el resumen en cero.
      });

    return () => {
      activo = false;
    };
  }, []);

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
      reportes.filter((reporte) => {
        const nivelUi = mapaNivel[reporte.nivel] ?? reporte.nivel;
        const coincideClasificacion =
          clasificacionActiva === "Todos" || nivelUi === clasificacionActiva;
        const coincideEstado =
          estadoActivo === "Todos" || reporte.estado === estadoActivo;

        return coincideClasificacion && coincideEstado;
      }),
    [clasificacionActiva, estadoActivo, reportes],
  );

  const resumen = useMemo(
    () => ({
      total: reportes.length,
      pendientes: reportes.filter((reporte) => reporte.estado === "Pendiente")
        .length,
      sePuedePasar: reportes.filter(
        (reporte) => mapaNivel[reporte.nivel] === "Se puede pasar",
      ).length,
      precaucion: reportes.filter(
        (reporte) => mapaNivel[reporte.nivel] === "Precaución",
      ).length,
    }),
    [reportes],
  );

  const reporteSeleccionado =
    reportes.find((reporte) => reporte.id === idSeleccionado) ?? null;

  if (cargando) return <EsqueletoPagina variante="tabla" panel />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Reportes"
          descripcion="Identificador, ubicación y clasificación por reporte. Filtrá por clasificación y estado para priorizar la carga del equipo."
        />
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
                  setClasificacionActiva(
                    evento.target.value as FiltroClasificacion,
                  )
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
                  <th scope="col" className={estilos.colIdentificador}>
                    N° de reporte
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
                  const nivelUi = mapaNivel[reporte.nivel] ?? reporte.nivel;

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
                        className={estilos.identificador}
                        title={reporte.id}
                        aria-label={`Identificador del reporte ${reporte.id}`}
                      >
                        {codigoReporte(reporte.id)}
                      </td>
                      <td>{ubicacionReporte(reporte)}</td>
                      <td>
                        {nivelUi === "Sin clasificar" ? (
                          <span className={estilos.estado}>Sin clasificar</span>
                        ) : (
                          <Clasificacion nivel={nivelUi as ClasificacionValor} />
                        )}
                      </td>
                      <td>{formatearFecha(reporte.createdAt)}</td>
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
                          state={datosTareaDesdeReporte(reporte)}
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
            {reportes.length} reportes registrados ·{" "}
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

          <p className={estilos.seleccion} title={idSeleccionado ?? undefined}>
            Seleccionado:{" "}
            <strong>
              {idSeleccionado ? codigoReporte(idSeleccionado) : "—"}
            </strong>
          </p>

          <Boton
            anchoCompleto
            onClick={() =>
              navigate("/tareas/nueva", {
                state: reporteSeleccionado
                  ? datosTareaDesdeReporte(reporteSeleccionado)
                  : null,
              })
            }
          >
            Crear tarea para el reporte seleccionado
          </Boton>
        </Tarjeta>
      </div>
    </>
  );
}
