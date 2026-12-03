import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  numeroReporte,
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
import { AvisoDuplicados } from "../componentes/copiloto/AvisoDuplicados";
import { ParteTurno } from "../componentes/copiloto/ParteTurno";
import { ParesSimilares } from "../componentes/copiloto/ParesSimilares";
import { ReporteWorkspacePanel } from "../componentes/reportes/ReporteWorkspacePanel";
// Copiloto global vive en AppShell (solo COE).
import estilos from "./Reportes.module.css";
import modalEstilos from "./ReporteModal.module.css";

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

// Minutos transcurridos desde la llegada del reporte; null si la fecha no es válida.
function minutosDesde(iso: string, ahoraMs: number): number | null {
  const desde = new Date(iso).getTime();
  if (Number.isNaN(desde)) return null;
  return Math.max(0, Math.floor((ahoraMs - desde) / 60000));
}

function formatearEspera(minutos: number | null): string {
  if (minutos === null) return "sin fecha";
  if (minutos < 1) return "recién";
  if (minutos < 60) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const restoMinutos = minutos % 60;
  if (horas < 24) {
    return restoMinutos === 0 ? `${horas} h` : `${horas} h ${restoMinutos} min`;
  }

  const dias = Math.floor(horas / 24);
  const restoHoras = horas % 24;
  return restoHoras === 0 ? `${dias} d` : `${dias} d ${restoHoras} h`;
}

type FiltroClasificacion = "Todos" | "Sin clasificar" | ClasificacionValor;
type FiltroTarea =
  | "Todas"
  | "Sin tarea"
  | "Asignada"
  | "En camino"
  | "Resuelta";
type OrdenReportes = "nuevos" | "antiguos";

function normalizarEstadoTarea(
  estado: unknown,
): "Libre" | "EnCamino" | "Resuelto" | null {
  if (estado == null) return null;
  const valor = String(estado).trim().toLowerCase();
  if (!valor) return null;
  if (valor === "2" || valor.includes("resuelt")) return "Resuelto";
  if (
    valor === "1" ||
    valor.includes("encamino") ||
    valor.includes("en camino") ||
    valor.includes("en_camino")
  ) {
    return "EnCamino";
  }
  if (valor === "0" || valor.includes("libre") || valor.includes("asignad"))
    return "Libre";
  return null;
}

function etiquetaTarea(estado: unknown): string {
  const normalizado = normalizarEstadoTarea(estado);
  if (normalizado === "Libre") return "Asignada";
  if (normalizado === "EnCamino") return "En camino";
  if (normalizado === "Resuelto") return "Resuelta";
  return "Sin tarea";
}

function coincideFiltroTarea(estado: unknown, filtro: FiltroTarea): boolean {
  if (filtro === "Todas") return true;
  const etiqueta = etiquetaTarea(estado);
  return etiqueta === filtro;
}

function claseEstadoReporte(estado: Reporte["estado"]): string {
  if (estado === "Pendiente") return estilos.badgePendiente;
  if (estado === "Clasificado") return estilos.badgeClasificado;
  if (estado === "Error") return estilos.badgeError;
  return estilos.badgeNeutro;
}

function claseEstadoTarea(estado: unknown): string {
  const normalizado = normalizarEstadoTarea(estado);
  if (normalizado === "Libre") return estilos.badgeTareaLibre;
  if (normalizado === "EnCamino") return estilos.badgeTareaEnCamino;
  if (normalizado === "Resuelto") return estilos.badgeTareaResuelta;
  return estilos.badgeNeutro;
}

const opcionesClasificacion: FiltroClasificacion[] = [
  "Todos",
  "Sin clasificar",
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

const opcionesTarea: FiltroTarea[] = [
  "Todas",
  "Sin tarea",
  "Asignada",
  "En camino",
  "Resuelta",
];

const opcionesOrden: { valor: OrdenReportes; etiqueta: string }[] = [
  { valor: "nuevos", etiqueta: "Más nuevos primero" },
  { valor: "antiguos", etiqueta: "Más antiguos primero" },
];

export function Reportes() {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [clasificacionActiva, setClasificacionActiva] =
    useState<FiltroClasificacion>("Todos");
  const [tareaActiva, setTareaActiva] = useState<FiltroTarea>("Todas");
  const [orden, setOrden] = useState<OrdenReportes>("nuevos");
  const [ahora, setAhora] = useState(() => Date.now());
  const [idSeleccionado, setIdSeleccionado] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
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

  // Refresca la espera cada minuto sin recargar los reportes.
  useEffect(() => {
    const intervalo = window.setInterval(() => setAhora(Date.now()), 60000);
    return () => window.clearInterval(intervalo);
  }, []);

  // Esc cierra el modal.
  useEffect(() => {
    if (!modalAbierto) return;
    function onEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setModalAbierto(false);
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [modalAbierto]);

  const reportesVisibles = useMemo(() => {
    const filtrados = reportes.filter((reporte) => {
      const nivelUi = mapaNivel[reporte.nivel] ?? reporte.nivel;
      const coincideClasificacion =
        clasificacionActiva === "Todos" || nivelUi === clasificacionActiva;
      const coincideTarea = coincideFiltroTarea(
        reporte.tareaEstado,
        tareaActiva,
      );

      return coincideClasificacion && coincideTarea;
    });

    const factor = orden === "antiguos" ? 1 : -1;
    return [...filtrados].sort((a, b) => {
      const fechaA = new Date(a.createdAt).getTime();
      const fechaB = new Date(b.createdAt).getTime();
      const diferencia = (fechaA || 0) - (fechaB || 0);
      return diferencia !== 0
        ? diferencia * factor
        : (a.numero - b.numero) * factor;
    });
  }, [clasificacionActiva, tareaActiva, orden, reportes]);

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
          descripcion="Identificador, ubicación y clasificación por reporte. Filtrá por clasificación y tarea, y elegí el orden de llegada para priorizar la carga del equipo."
        />
        <div className={estilos.acciones}>
          <Boton variante="secundario" to="/reportes/mis">
            Mis reportes
          </Boton>
        </div>
      </div>

      {/* parte de turno: bajo demanda, nunca al montar (cuota de IA compartida) */}
      <ParteTurno />

      {/* aviso del copiloto: reportes que parecen duplicados (si no hay, no muestra nada) */}
      <AvisoDuplicados />
      <ParesSimilares />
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
              <label htmlFor="filtro-tarea">Tarea</label>
              <select
                id="filtro-tarea"
                value={tareaActiva}
                onChange={(evento) =>
                  setTareaActiva(evento.target.value as FiltroTarea)
                }
              >
                {opcionesTarea.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>

            <div className={estilos.filtro}>
              <label htmlFor="filtro-orden">Orden</label>
              <select
                id="filtro-orden"
                value={orden}
                onChange={(evento) =>
                  setOrden(evento.target.value as OrdenReportes)
                }
              >
                {opcionesOrden.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={estilos.contenedorTabla}>
            <table
              className={estilos.tabla}
              aria-label="Lista de reportes del COE"
            >
              <caption className={estilos.ocultoVisualmente}>
                Reportes recibidos, filtrables por clasificación y tarea,
                ordenables por llegada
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
                  <th scope="col" className={estilos.colLlegada}>
                    Llegada
                  </th>
                  <th scope="col" className={estilos.colEstado}>
                    Estado
                  </th>
                  <th scope="col" className={estilos.colTarea}>
                    Tarea
                  </th>
                </tr>
              </thead>
              <tbody>
                {reportesVisibles.map((reporte) => {
                  const seleccionado = reporte.id === idSeleccionado;
                  const nivelUi = mapaNivel[reporte.nivel] ?? reporte.nivel;
                  const esperaMinutos = reporte.tareaId
                    ? null
                    : minutosDesde(reporte.createdAt, ahora);
                  const esperaCritica =
                    esperaMinutos !== null && esperaMinutos >= 60;

                  return (
                    <tr
                      key={reporte.id}
                      className={
                        seleccionado
                          ? `${estilos.fila} ${estilos.filaSeleccionada}`
                          : estilos.fila
                      }
                      tabIndex={0}
                      aria-current={seleccionado ? "true" : undefined}
                      aria-expanded={seleccionado ? modalAbierto : undefined}
                      onClick={() => {
                        setIdSeleccionado(reporte.id);
                        setModalAbierto(true);
                      }}
                      onKeyDown={(evento) => {
                        if (evento.target !== evento.currentTarget) return;
                        if (evento.key === "Enter" || evento.key === " ") {
                          evento.preventDefault();
                          setIdSeleccionado(reporte.id);
                          setModalAbierto(true);
                        }
                      }}
                    >
                      <td
                        className={estilos.identificador}
                        data-label="N° de reporte"
                        title={reporte.id}
                        aria-label={`Identificador del reporte ${numeroReporte(reporte.numero)}`}
                      >
                        {numeroReporte(reporte.numero)}
                      </td>
                      <td data-label="Dirección">
                        <span
                          className={estilos.direccion}
                          title={ubicacionReporte(reporte)}
                        >
                          {ubicacionReporte(reporte)}
                        </span>
                      </td>
                      <td data-label="Clasificación">
                        {nivelUi === "Sin clasificar" ? (
                          <span
                            className={`${estilos.badge} ${estilos.badgeNeutro}`}
                          >
                            Sin clasificar
                          </span>
                        ) : (
                          <Clasificacion
                            nivel={nivelUi as ClasificacionValor}
                          />
                        )}
                      </td>
                      <td data-label="Llegada">
                        <div className={estilos.llegada}>
                          <span className={estilos.fecha}>
                            {formatearFecha(reporte.createdAt)}
                          </span>
                          {esperaMinutos !== null ? (
                            <span
                              className={
                                esperaCritica
                                  ? `${estilos.espera} ${estilos.esperaAlerta}`
                                  : estilos.espera
                              }
                            >
                              {esperaMinutos < 1
                                ? "Recién llegado"
                                : `Esperando ${formatearEspera(esperaMinutos)}`}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td data-label="Estado">
                        <span
                          className={`${estilos.badge} ${claseEstadoReporte(reporte.estado)}`}
                        >
                          {reporte.estado}
                        </span>
                      </td>
                      <td data-label="Tarea">
                        {reporte.tareaId ? (
                          <Link
                            className={`${estilos.badge} ${estilos.badgeLink} ${claseEstadoTarea(reporte.tareaEstado)}`}
                            to={`/tareas/${reporte.tareaId}`}
                          >
                            {etiquetaTarea(reporte.tareaEstado)}
                          </Link>
                        ) : (
                          <span
                            className={`${estilos.badge} ${estilos.badgeNeutro}`}
                          >
                            Sin tarea
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {reportesVisibles.length === 0 ? (
                  <tr className={estilos.filaVacia}>
                    <td colSpan={6} data-label="">
                      No hay reportes que coincidan con los filtros elegidos.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <p className={estilos.pieTabla}>
            {reportes.length} reportes registrados · {resumen.pendientes}{" "}
            pendientes de clasificar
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
              {reporteSeleccionado
                ? numeroReporte(reporteSeleccionado.numero)
                : "—"}
            </strong>
          </p>

        </Tarjeta>
      </div>

      {modalAbierto && reporteSeleccionado ? (
        <div
          className={modalEstilos.backdrop}
          role="presentation"
          onClick={() => setModalAbierto(false)}
        >
          <div
            className={modalEstilos.modal}
            role="dialog"
            aria-modal="true"
            aria-label="Opciones del reporte"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className={modalEstilos.close}
              aria-label="Cerrar"
              onClick={() => setModalAbierto(false)}
            >
              ✕
            </button>

            <ReporteWorkspacePanel
              reporte={reporteSeleccionado}
              onCambiarReporte={(actualizado) =>
                setReportes((actual) => actual.map((r) => (r.id === actualizado.id ? actualizado : r)))
              }
              onCrearTarea={(reporteId, tarea) =>
                setReportes((actual) =>
                  actual.map((r) =>
                    r.id === reporteId
                      ? { ...r, tareaId: tarea.id, tareaEstado: tarea.estado }
                      : r,
                  ),
                )
              }
            />

            <div className={modalEstilos.pie}>
              <Link
                className={modalEstilos.full}
                to={`/reportes/${reporteSeleccionado.id}`}
              >
                Ver detalle completo
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
