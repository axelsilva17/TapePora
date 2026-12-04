import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  numeroReporte,
  obtenerReportesPaginados,
  type Reporte,
  type PaginacionReporte,
} from "../api/reportes";
import { obtenerCantidadVecinos } from "../api/usuarios";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { UbicacionReporte } from "../componentes/reportes/UbicacionReporte";
import {
  Boton,
  Clasificacion,
  EsqueletoPagina,
  Tarjeta,
  type ClasificacionValor,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import { AvisoDuplicados } from "../componentes/copiloto/AvisoDuplicados";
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

// Fecha corta para filas parejas: "03/12 20:38". La fecha completa va en el tooltip.
function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatearFechaCompleta(iso: string): string {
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
// Pestañas de tarea: por defecto se ve lo que requiere acción; lo resuelto se atenúa.
type FiltroTarea = "Todas" | "Requieren acción" | "Asignadas" | "Resueltas";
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

// Etiqueta de tarea: solo se muestra cuando hay algo que decir.
// "Sin tarea" → guion; el semáforo queda reservado para la clasificación.
function etiquetaTarea(estado: unknown): string | null {
  const normalizado = normalizarEstadoTarea(estado);
  if (normalizado === "Libre") return "Asignada";
  if (normalizado === "EnCamino") return "En camino";
  if (normalizado === "Resuelto") return "Resuelta";
  return null;
}

function esTareaResuelta(estado: unknown): boolean {
  return normalizarEstadoTarea(estado) === "Resuelto";
}

function coincideFiltroTarea(reporte: Reporte, filtro: FiltroTarea): boolean {
  if (filtro === "Todas") return true;
  const normalizado = normalizarEstadoTarea(reporte.tareaEstado);
  const tieneTarea = Boolean(reporte.tareaId);
  if (filtro === "Resueltas") return normalizado === "Resuelto";
  if (filtro === "Asignadas") return tieneTarea && normalizado !== "Resuelto";
  // Requieren acción: todavía no está resuelta.
  return normalizado !== "Resuelto";
}

function contarPorTarea(filtro: FiltroTarea, reportes: Reporte[]): number {
  return reportes.filter((reporte) => coincideFiltroTarea(reporte, filtro)).length;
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
  "Requieren acción",
  "Asignadas",
  "Resueltas",
];

// Tarea: etiqueta solo cuando hay algo que decir; sin tarea → guion.
function CeldaTarea({ reporte }: { reporte: Reporte }) {
  const etiqueta = etiquetaTarea(reporte.tareaEstado);
  if (!reporte.tareaId || !etiqueta) {
    return (
      <span className={estilos.tareaVacia} title="Sin tarea">
        —
      </span>
    );
  }
  if (etiqueta === "Resuelta") {
    return <span className={`${estilos.badge} ${estilos.badgeNeutro}`}>Resuelta</span>;
  }
  if (etiqueta === "Asignada") {
    return <span className={`${estilos.badge} ${estilos.badgeNeutro}`}>Asignada</span>;
  }
  return <span className={estilos.tareaSimple}>En camino</span>;
}

const opcionesOrden: { valor: OrdenReportes; etiqueta: string }[] = [
  { valor: "nuevos", etiqueta: "Más nuevos primero" },
  { valor: "antiguos", etiqueta: "Más antiguos primero" },
];

export function Reportes() {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [paginaReportes, setPaginaReportes] = useState<PaginacionReporte>({
    items: [],
    total: 0,
    pagina: 1,
    porPagina: 20,
    totalPaginas: 1,
  });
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

    obtenerReportesPaginados(paginaReportes.pagina, paginaReportes.porPagina)
      .then((lista) => {
        if (activo) {
          setReportes(lista?.items ?? []);
          setPaginaReportes((ant) => ({
            ...ant,
            items: lista?.items ?? [],
            total: lista?.total ?? 0,
            pagina: lista?.pagina ?? 1,
            porPagina: lista?.porPagina ?? paginaReportes.porPagina,
            totalPaginas: Math.ceil((lista?.total ?? 0) / (lista?.porPagina ?? paginaReportes.porPagina)) || 1,
          }));
        }
      })
      .catch((error) => {
        console.error("Error al cargar reportes paginados:", error);
        // Sin datos: se muestra la tabla vacía y el resumen en cero.
        setReportes([]);
        setPaginaReportes((ant) => ({
          ...ant,
          items: [],
          total: 0,
          pagina: 1,
          totalPaginas: 1,
        }));
      });

    obtenerCantidadVecinos()
      .then((cantidad) => {
        if (activo) setCantidadVecinos(cantidad);
      })
      .catch((error) => {
        console.error("Error al obtener vecinos:", error);
      });

    return () => {
      activo = false;
    };
  }, [paginaReportes.pagina, paginaReportes.porPagina]);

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
    const datos = reportes || [];
    const filtrados = datos.filter((reporte) => {
      const nivelUi = mapaNivel[reporte.nivel] ?? reporte.nivel;
      const coincideClasificacion =
        clasificacionActiva === "Todos" || nivelUi === clasificacionActiva;
      const coincideTarea = coincideFiltroTarea(reporte, tareaActiva);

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

  const resumen = useMemo(() => {
    const items = paginaReportes?.items || [];
    return {
      total: paginaReportes?.total ?? 0,
      pendientes: items.filter((reporte) => reporte.estado === "Pendiente")
        .length,
      sePuedePasar: items.filter(
        (reporte) => mapaNivel[reporte.nivel] === "Se puede pasar",
      ).length,
      precaucion: items.filter(
        (reporte) => mapaNivel[reporte.nivel] === "Precaución",
      ).length,
    };
  }, [paginaReportes]);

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

      {/* aviso del copiloto: reportes que parecen duplicados (si no hay, no muestra nada) */}
      <AvisoDuplicados />
      <div className={estilos.grilla}>
        <Tarjeta className={estilos.tablaCard}>
          {/* Filtros como desplegables: no compiten por la fila. */}
          <div className={estilos.filtros}>
            <div className={estilos.filtro}>
              <label className={estilos.filtroTitulo} htmlFor="filtro-clasificacion">
                Clasificación
              </label>
              <select
                id="filtro-clasificacion"
                className={estilos.filtroSelect}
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
              <label className={estilos.filtroTitulo} htmlFor="filtro-tarea">
                Tarea
              </label>
              <select
                id="filtro-tarea"
                className={estilos.filtroSelect}
                value={tareaActiva}
                onChange={(evento) =>
                  setTareaActiva(evento.target.value as FiltroTarea)
                }
              >
                {opcionesTarea.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {`${opcion} (${contarPorTarea(opcion, reportes)})`}
                  </option>
                ))}
              </select>
            </div>

            <div className={estilos.filtro}>
              <label className={estilos.filtroTitulo} htmlFor="filtro-orden">
                Orden
              </label>
              <select
                id="filtro-orden"
                className={estilos.filtroSelect}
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
                  // "Esperando X" vuelve ámbar solo después de umbral (24 h).
                  const esperaCritica =
                    esperaMinutos !== null && esperaMinutos >= 1440;

                  return (
                    <tr
                      key={reporte.id}
                      className={
                        [
                          estilos.fila,
                          seleccionado ? estilos.filaSeleccionada : "",
                          esTareaResuelta(reporte.tareaEstado)
                            ? estilos.filaResuelta
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ")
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
                        <UbicacionReporte reporte={reporte} />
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
                          <span
                            className={estilos.fecha}
                            title={formatearFechaCompleta(reporte.createdAt)}
                          >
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
                                ? "esperando recién llegado"
                                : `esperando ${formatearEspera(esperaMinutos)}`}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td data-label="Tarea">
                        <CeldaTarea reporte={reporte} />
                      </td>
                    </tr>
                  );
                })}
                {reportesVisibles.length === 0 ? (
                  <tr className={estilos.filaVacia}>
                    <td colSpan={5} data-label="">
                      No hay reportes que coincidan con los filtros elegidos.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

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
