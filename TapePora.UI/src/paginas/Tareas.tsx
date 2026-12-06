import {
  ListOrdered, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  nivelParaClasificacion,
  numeroReporte,
  obtenerReportesPaginados,
} from "../api/reportes";
import {
  guardarOrdenVisita,
  obtenerTareas,
  TURNO_ORDEN_VISITA,
  type TareaDto,
} from "../api/tareas";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  EsqueletoPagina,
  EstadoTarea,
  Tarjeta,
  type EstadoTareaValor,
} from "../componentes/ui";
import estilos from "./Tareas.module.css";

// --- Principio de chunking: dividimos la información en páginas manejables ---
// En lugar de traer todos los reportes (que puede ser abrumador), usamos paginación
// de 20 en 20 para mantener la interface liviana y escaneable.
// Esto respeta la memoria de trabajo humana de 5-7 elementos: mostramos menos, entendemos más.
type PaginaReportes = {
  items: any[];
  total: number;
  paginaActual: number;
  totalPaginas: number;
};

function usarPaginaReportes(
  datos: { items: any[]; total: number; pagina: number; totalPaginas: number } | null | undefined
): PaginaReportes {
  if (!datos) return { items: [], total: 0, paginaActual: 1, totalPaginas: 1 };
  return {
    items: datos.items,
    total: datos.total,
    paginaActual: datos.pagina,
    totalPaginas: datos.totalPaginas,
  };
}

// Helper: formatear el número de reporte como R-001
// Usamos numeroReporte desde la API en su lugar

// Tipo interno para los reportes que necesitamos en Tareas
type ReporteResumen = {
  id: string;
  numero?: number | null;
  nivel?: string | null;
};

// El backend guarda "EnCamino"; la píldora existente usa "En camino".
function etiquetaEstado(estado: TareaDto["estado"]): EstadoTareaValor {
  return estado === "EnCamino" ? "En camino" : estado;
}

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";

  return fecha.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function tareaCreatedAtMs(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : Date.now();
}

function pesoNivel(nivel: string): number {
  switch (nivel) {
    case "NoSePuedePasar":
      return 3;
    case "Precaucion":
      return 2;
    case "SePuedePasar":
      return 1;
    default:
      return 0;
  }
}

function distanciaMetros(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const radioTierra = 6371000;
  const aRad = (a.lat * Math.PI) / 180;
  const bRad = (b.lat * Math.PI) / 180;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRad) * Math.cos(bRad) * Math.sin(dLng / 2) ** 2;
  return 2 * radioTierra * Math.asin(Math.sqrt(h));
}

function formatoDistancia(metros: number): string {
  return metros >= 1000
    ? `${(metros / 1000).toFixed(1)} km`
    : `${Math.round(metros)} m`;
}

function esperaTexto(iso: string): string {
  const minutos = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

function nivelTexto(nivel: string): string {
  return nivelParaClasificacion(nivel) ?? "Sin clasificar";
}

// Parada de visita: coordenadas reales o null (nunca se inventa ubicación).
type Parada = {
  tarea: TareaDto;
  reporte: ReporteResumen;
  lat: number | null;
  lng: number | null;
};

function tieneCoords(p: Parada): boolean {
  return p.lat != null && p.lng != null;
}

function distanciaSegura(a: Parada, b: Parada): number {
  if (!tieneCoords(a) || !tieneCoords(b)) return Number.POSITIVE_INFINITY;
  return distanciaMetros(
    { lat: a.lat as number, lng: a.lng as number },
    { lat: b.lat as number, lng: b.lng as number },
  );
}

export function Tareas() {
  const navigate = useNavigate();
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const [paginaReportes, setPaginaReportes] = useState<PaginaReportes>({
    items: [],
    total: 0,
    paginaActual: 1,
    totalPaginas: 1,
  });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [cuadrillaElegida, setCuadrillaElegida] = useState("");
  const [orden, setOrden] = useState<Parada[] | null>(null);
  const [anuncioOrden, setAnuncioOrden] = useState("");
  const [guardandoOrden, setGuardandoOrden] = useState(false);
  const [ordenGuardada, setOrdenGuardada] = useState(false);
  const [errorGuardarOrden, setErrorGuardarOrden] = useState<string | null>(null);
  const [porPagina, setPorPagina] = useState(20);

  // Cargar tareas
  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);

    obtenerTareas()
      .then((lista) => {
        if (activo) setTareas(lista);
      })
      .catch(() => {
        if (!activo) return;
        setTareas([]);
        setError("No se pudieron cargar las tareas. Intentá nuevamente.");
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [intento]);

  // Cargar reportes con paginación (chunking)
  useEffect(() => {
    let activo = true;
    setCargando(true);

    obtenerReportesPaginados(1, porPagina).then((datos) => {
      if (activo) setPaginaReportes({
        items: datos.items,
        total: datos.total,
        paginaActual: datos.pagina,
        totalPaginas: datos.totalPaginas,
      });
    }).catch(() => {
      if (activo) setPaginaReportes({ items: [], total: 0, paginaActual: 1, totalPaginas: 1 });
    }).finally(() => {
      if (activo) setCargando(false);
    });

    return () => {
      activo = false;
    };
  }, [porPagina]);

  const cuadrillasConPendientes = useMemo(() => {
    const porId = new Map<string, string>();
    for (const tarea of tareas) {
      if (tarea.estado === "Resuelto" || !tarea.cuadrillaId) continue;
      if (!porId.has(tarea.cuadrillaId)) {
        porId.set(
          tarea.cuadrillaId,
          tarea.cuadrillaNombre ?? "Cuadrilla sin nombre",
        );
      }
    }
    return [...porId.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [tareas]);

  function elegirCuadrilla(id: string) {
    setCuadrillaElegida(id);
    setOrden(null);
    setAnuncioOrden("");
    setOrdenGuardada(false);
    setErrorGuardarOrden(null);
  }

  // Determinístico y sin IA: arranca por la parada más urgente y desde ahí
  // siempre va a la más cercana que quede (vecino más cercano).
  // No se inventa ubicación: las paradas sin coordenadas reales van al final y no generan distancia.
  function sugerirOrden() {
    if (!cuadrillaElegida) return;

    setOrdenGuardada(false);
    setErrorGuardarOrden(null);

    // Map de reportes reales por id (incluye coordenadas reales del reporte).
    const porId = new Map<string | null, ReporteResumen>();
    const coordsPorReporte = new Map<string, { lat: number | null; lng: number | null }>();

    for (const reporte of paginaReportes.items ?? []) {
      if (!reporte?.id) continue;
      porId.set(reporte.id, { id: reporte.id, numero: reporte.numero, nivel: reporte.nivel });
      coordsPorReporte.set(reporte.id, { lat: reporte.lat ?? null, lng: reporte.lng ?? null });
    }
    for (const tarea of tareas) {
      if (!tarea.reporteId) continue;
      if (!porId.has(tarea.reporteId)) {
        porId.set(tarea.reporteId, { id: tarea.reporteId, numero: tarea.reporteNumero, nivel: tarea.reporteEstado });
      }
    }

    const paradas: Parada[] = [...tareas]
      .filter(t => t.cuadrillaId === cuadrillaElegida && t.estado !== "Resuelto")
      .map(t => {
        const coords = t.reporteId ? coordsPorReporte.get(t.reporteId) : undefined;
        return {
          tarea: t,
          reporte: porId.get(t.reporteId) || { id: t.reporteId, numero: t.reporteNumero, nivel: t.reporteEstado || "Sin clasificar" },
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
        };
      })
      .filter(p => p.reporte.id);

    if (paradas.length === 0) {
      setOrden([]);
      setAnuncioOrden(
        "No hay paradas con ubicación para ordenar en esta cuadrilla.",
      );
      return;
    }

    // Ordenar por nivel de urgencia (mayor peso = más urgente)
    const ordenado = [...paradas].sort(
      (a, b) =>
        pesoNivel(b.reporte.nivel ?? "") - pesoNivel(a.reporte.nivel ?? ""),
    );

    const ruta: Parada[] = [ordenado[0]];
    const pendientes = ordenado.slice(1);

    let actual = ruta[0];

    while (pendientes.length > 0) {
      let indiceCercano = 0;
      let menorDistancia = distanciaSegura(actual, pendientes[0]);
      for (let i = 1; i < pendientes.length; i += 1) {
        const distancia = distanciaSegura(actual, pendientes[i]);
        if (distancia < menorDistancia) {
          menorDistancia = distancia;
          indiceCercano = i;
        }
      }
      actual = pendientes[indiceCercano];
      ruta.push(actual);
      pendientes.splice(indiceCercano, 1);
    }

    setOrden(ruta);
    setAnuncioOrden(`Orden listo: ${ruta.length} paradas.`);
  }

  // Guarda la sugerencia mostrada como orden de visita persistido (COE).
  // No inventa calles ni coordenadas: nombreCalle queda null; visitado arranca en false.
  async function guardarOrden() {
    if (!cuadrillaElegida || !orden || orden.length === 0 || guardandoOrden) return;

    setGuardandoOrden(true);
    setErrorGuardarOrden(null);

    try {
      const paradas = orden.map((parada, indice) => ({
        reporteId: parada.tarea.reporteId,
        tareaId: parada.tarea.id,
        orden: indice + 1,
        nombreCalle: null,
        visitado: false,
      }));

      const guardada = await guardarOrdenVisita({
        cuadrillaId: cuadrillaElegida,
        turno: TURNO_ORDEN_VISITA,
        paradas,
      });

      setOrdenGuardada(true);
      setAnuncioOrden(`Orden guardado: ${guardada.paradas.length} paradas.`);
    } catch {
      setOrdenGuardada(false);
      setErrorGuardarOrden("No se pudo guardar el orden. Intentá nuevamente.");
    } finally {
      setGuardandoOrden(false);
    }
  }

  const distanciaTotal = orden
    ? orden.reduce((total, parada, indice) => {
        if (indice === 0) return 0;
        const tramo = distanciaSegura(orden[indice - 1], parada);
        // Sin coordenadas no hay tramo calculable: no se inventa distancia.
        return Number.isFinite(tramo) ? total + tramo : total;
      }, 0)
    : 0;

  if (cargando) return <EsqueletoPagina variante="tabla" panel />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Tareas y cuadrillas"
          descripcion="Tareas guardadas, su estado y la cuadrilla asignada."
        />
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

            {error ? (
              <div className={estilos.vacio}>
                <BannerInfo titulo="No se pudo cargar el listado">
                  El servidor no devolvió las tareas. Volvé a intentar antes de
                  crear una nueva.
                </BannerInfo>
                <Boton
                  variante="secundario"
                  onClick={() => setIntento((valor) => valor + 1)}
                >
                  Reintentar
                </Boton>
              </div>
            ) : tareas.length === 0 ? (
              <div className={estilos.vacio}>
                <p className={estilos.vacioTitulo}>No hay tareas registradas</p>
                <p className={estilos.vacioTexto}>
                  Cuando se asigne una tarea desde un reporte, aparecerá en este
                  listado.
                </p>
              </div>
            ) : (
              <div className={estilos.contenedorTabla}>
                <table className={estilos.tabla}>
                  <thead>
                    <tr>
                      <th scope="col" className={estilos.colTarea}>
                        Tarea
                      </th>
                      <th scope="col" className={estilos.colDescripcion}>
                        Descripción
                      </th>
                      <th scope="col" className={estilos.colCuadrilla}>
                        Cuadrilla
                      </th>
                      <th scope="col" className={estilos.colEstado}>
                        Estado
                      </th>
                      <th scope="col" className={estilos.colCreada}>
                        Creada
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tareas.map((tarea) => (
                      <tr
                        key={tarea.id}
                        className={
                          tarea.estado === "Resuelto"
                            ? `${estilos.fila} ${estilos.filaResuelta}`
                            : estilos.fila
                        }
                        onClick={() => navigate(`/tareas/${tarea.id}`)}
                        onKeyDown={(evento) => {
                          if (evento.key === "Enter" || evento.key === " ") {
                            evento.preventDefault();
                            navigate(`/tareas/${tarea.id}`);
                          }
                        }}
                        tabIndex={0}
                        role="link"
                        aria-label={`Ver detalle de ${numeroReporte(tarea.reporteNumero ?? 0)}`}
                      >
                        <td className={estilos.celdaTarea}>
                          {numeroReporte(tarea.reporteNumero)}
                        </td>
                        <td className={estilos.descripcionTabla}>
                          {tarea.descripcion || "Sin descripción"}
                        </td>
                        <td>{tarea.cuadrillaNombre ?? "Sin cuadrilla"}</td>
                        <td>
                          <EstadoTarea estado={etiquetaEstado(tarea.estado)} />
                        </td>
                        <td className={estilos.meta}>
                          {formatearFecha(tarea.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Tarjeta>
        </div>

        <div className={estilos.columna}>
          <Tarjeta>
            <div className={estilos.cabeceraTarjeta}>
              <h2 className={estilos.tituloTarjeta}>Orden de visita</h2>
            </div>
            <p className={estilos.nota}>
              Sugiere en qué orden recorrer las paradas pendientes de una
              cuadrilla. No modifica ninguna tarea.
            </p>

            <div className={estilos.controles}>
              <label className={estilos.ocultoVisualmente} htmlFor="orden-cuadrilla">
                Cuadrilla
              </label>
              <select
                id="orden-cuadrilla"
                className={estilos.selectorCuadrilla}
                value={cuadrillaElegida}
                onChange={(evento) => elegirCuadrilla(evento.target.value)}
              >
                <option value="">Elegí una cuadrilla</option>
                {cuadrillasConPendientes.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
              <Boton
                variante="secundario"
                icono={<ListOrdered size={14} />}
                onClick={sugerirOrden}
                disabled={!cuadrillaElegida}
              >
                Sugerir orden
              </Boton>
            </div>

            {cuadrillasConPendientes.length === 0 ? (
              <p className={estilos.vacioTexto}>
                No hay tareas pendientes asignadas a una cuadrilla.
              </p>
            ) : null}

            {orden && orden.length === 0 ? (
              <p className={estilos.vacioTexto}>
                No hay paradas con ubicación para ordenar en esta cuadrilla.
              </p>
            ) : null}

            {orden && orden.length > 0 ? (
              <>
                <p className={estilos.meta}>
                  Total: {orden.length} {orden.length === 1 ? "parada" : "paradas"}
                  {orden.length > 1
                    ? ` · ~${formatoDistancia(distanciaTotal)} entre paradas`
                    : ""}
                </p>
                <ol className={estilos.listaOrden}>
                  {orden.map((parada, indice) => (
                    <li key={parada.tarea.id} className={estilos.itemOrden}>
                      <div className={estilos.textoOrden}>
                        <Link
                          to={`/tareas/${parada.tarea.id}`}
                          className={estilos.enlaceOrden}
                        >
                          {numeroReporte(parada.tarea.reporteNumero ?? 0)} ·{" "}
                          {nivelTexto(parada.reporte.nivel ?? "Sin clasificar")}
                        </Link>
                        <span className={estilos.meta}>
                          Espera {esperaTexto(parada.tarea.createdAt)}
                          {indice > 0 &&
                          Number.isFinite(
                            distanciaSegura(orden[indice - 1], parada),
                          )
                            ? ` · a ${formatoDistancia(
                                distanciaSegura(orden[indice - 1], parada),
                              )} de la anterior`
                            : ""}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className={estilos.acciones}>
                  <Boton
                    onClick={guardarOrden}
                    disabled={guardandoOrden}
                  >
                    {guardandoOrden ? "Guardando…" : "Guardar orden"}
                  </Boton>
                  <Boton
                    variante="secundario"
                    onClick={() => {
                      setOrden(null);
                      setOrdenGuardada(false);
                      setErrorGuardarOrden(null);
                    }}
                  >
                    Descartar
                  </Boton>
                </div>
                {ordenGuardada ? (
                  <p className={estilos.meta} role="status">
                    Orden guardado. La cuadrilla ya puede verlo.
                  </p>
                ) : null}
                {errorGuardarOrden ? (
                  <p className={estilos.error} role="alert">
                    {errorGuardarOrden}
                  </p>
                ) : null}
                <p className={estilos.nota}>
                  Empieza por la parada más urgente y sigue por la más cercana.
                  La distancia no sigue calles: es una guía, no una ruta.
                </p>
              </>
            ) : null}

            <span
              className={estilos.ocultoVisualmente}
              role="status"
              aria-live="polite"
            >
              {anuncioOrden}
            </span>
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