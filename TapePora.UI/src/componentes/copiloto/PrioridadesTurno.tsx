// Prioridades del turno: contenido de la pestaña "Situación" del copiloto.
// El orden lo calculan reglas del COE (nunca la IA): qué atender primero.
// `motivo` viene del backend (`GET /api/copiloto/prioridades-turno`): IA si hay
// respuesta válida, si no regla. Si el endpoint falla, caemos al cálculo local
// con reglas (`calcular`) usando `obtenerReportes` + `obtenerTareas`.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  obtenerPrioridadesTurno,
  type PrioridadTurno,
  type PrioridadesTurnoRespuesta,
} from "../../api/copiloto";
import {
  nivelParaClasificacion,
  numeroReporte,
  obtenerReportes,
  type Reporte,
} from "../../api/reportes";
import { obtenerTareas, type TareaDto } from "../../api/tareas";
import panelEstilos from "./CopilotoOperativo.module.css";
import estilos from "./PrioridadesTurno.module.css";

const MAXIMA = 5;

function fechaMs(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : Date.now();
}

function esperaTexto(iso: string): string {
  const minutos = Math.max(0, Math.floor((Date.now() - fechaMs(iso)) / 60000));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

function nivelTexto(nivel: string): string {
  return nivelParaClasificacion(nivel) ?? "Sin clasificar";
}

// Lista corta y determinística: críticos sin tarea, tareas sin cuadrilla y
// reportes que llevan más tiempo esperando. Nunca decide: solo ordena.
// Fallback por reglas cuando el endpoint del backend no está disponible:
// mismo cálculo de siempre, con `motivo` por reglas (sin IA).
function calcular(reportes: Reporte[], tareas: TareaDto[]): PrioridadTurno[] {
  const prioridades: PrioridadTurno[] = [];

  for (const reporte of reportes) {
    if (reporte.tareaId) continue;
    const critica = reporte.nivel === "NoSePuedePasar";
    const motivo = `Sin tarea asignada · espera ${esperaTexto(reporte.createdAt)}`;
    prioridades.push({
      clave: `reporte-${reporte.id}`,
      titulo: `${numeroReporte(reporte.numero)} · ${nivelTexto(reporte.nivel)}`,
      motivo,
      critica,
      ruta: `/reportes/${reporte.id}`,
      peso: critica ? 0 : 2,
      desde: fechaMs(reporte.createdAt),
      motivoRegla: motivo,
      motivoIa: null,
    });
  }

  for (const tarea of tareas) {
    if (tarea.estado === "Resuelto" || tarea.cuadrillaId) continue;
    const motivo = `Sin cuadrilla · espera ${esperaTexto(tarea.createdAt)}`;
    prioridades.push({
      clave: `tarea-${tarea.id}`,
      titulo: `Tarea de ${numeroReporte(tarea.reporteNumero)}`,
      motivo,
      critica: false,
      ruta: `/tareas/${tarea.id}`,
      peso: 1,
      desde: fechaMs(tarea.createdAt),
      motivoRegla: motivo,
      motivoIa: null,
    });
  }

  return prioridades
    .sort((a, b) => a.peso - b.peso || a.desde - b.desde)
    .slice(0, MAXIMA);
}

export function PrioridadesTurno({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<PrioridadTurno[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  // Memoria del backend: se expone tal cual, sin añadir texto obligatorio.
  const [memoriaUsada, setMemoriaUsada] = useState(false);
  const [memoriaCount, setMemoriaCount] = useState(0);

  // Cada pedido lleva un número: si llega una respuesta vieja, la ignoramos.
  const solicitudRef = useRef(0);
  // La pestaña es el disparador: calculamos una sola vez por montaje.
  const yaPedidoRef = useRef(false);

  async function cargar() {
    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;
    setCargando(true);
    setError(false);
    setMemoriaUsada(false);
    setMemoriaCount(0);

    try {
      // 1) Backend: reglas eligen qué entra y el orden; el `motivo` viene
      //    redactado por IA si hay respuesta válida, si no por reglas.
      //    No decidimos acá; mostramos `motivo` tal cual. No reordenamos.
      try {
        const respuesta = await obtenerPrioridadesTurno();
        if (solicitudRef.current !== solicitud) return;

        // Compatibilidad: si llega un array crudo, usarlo tal cual.
        // Si viene `{ prioridades, memoriaUsada, memoriaCount }`, leer campos.
        let lista: unknown;
        let usoMemoria = false;
        let conteoMemoria = 0;

        if (Array.isArray(respuesta)) {
          lista = respuesta;
        } else if (respuesta && typeof respuesta === "object") {
          const r = respuesta as Partial<PrioridadesTurnoRespuesta>;
          lista = r.prioridades;
          usoMemoria = r.memoriaUsada === true;
          conteoMemoria =
            typeof r.memoriaCount === "number" && Number.isFinite(r.memoriaCount)
              ? r.memoriaCount
              : 0;
        }

        // Si `prioridades` no es array, respuesta inválida -> fallback local `calcular`.
        if (!Array.isArray(lista)) throw new Error("Respuesta inválida");

        // No reordenamos: respetamos el orden del backend.
        setItems(lista as PrioridadTurno[]);
        setMemoriaUsada(usoMemoria);
        setMemoriaCount(conteoMemoria);
        return;
      } catch {
        // Si el endpoint falla o responde inválido, caemos al cálculo local con reglas.
        if (solicitudRef.current !== solicitud) return;
      }

      // 2) Fallback por reglas (sin IA): mismo cálculo de siempre.
      const [reportes, tareas] = await Promise.allSettled([
        obtenerReportes(),
        obtenerTareas(),
      ]);
      if (solicitudRef.current !== solicitud) return;

      // Si fallan las dos fuentes no hay nada que ordenar: mostramos el error.
      if (reportes.status === "rejected" && tareas.status === "rejected") {
        setError(true);
        setMemoriaUsada(false);
        setMemoriaCount(0);
        return;
      }

      // Fallback por reglas (sin IA): mismo cálculo de siempre; sin memoria.
      setItems(
        calcular(
          reportes.status === "fulfilled" ? reportes.value : [],
          tareas.status === "fulfilled" ? tareas.value : [],
        ),
      );
      setMemoriaUsada(false);
      setMemoriaCount(0);
    } catch {
      if (solicitudRef.current === solicitud) {
        setError(true);
        setMemoriaUsada(false);
        setMemoriaCount(0);
      }
    } finally {
      if (solicitudRef.current === solicitud) setCargando(false);
    }
  }

  // Cambiar de pestaña no repite el pedido: el ref lo garantiza.
  useEffect(() => {
    if (!visible || yaPedidoRef.current) return;
    yaPedidoRef.current = true;
    void cargar();
    // Solo reacciona a la visibilidad de la pestaña, no a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const anuncio = error
    ? "No pudimos calcular las prioridades."
    : items
      ? items.length > 0
        ? `${items.length} prioridades del turno.`
        : "Sin prioridades pendientes."
      : "";

  if (!visible) return null;

  return (
    <article
      className={panelEstilos.tarjeta}
      data-memoria-usada={memoriaUsada ? "true" : "false"}
      data-memoria-count={memoriaCount}
    >
      <span className={panelEstilos.tipo}>Prioridades del turno</span>

      {!cargando && error ? (
        <div className={estilos.bloqueError}>
          <p className={panelEstilos.error}>
            No pudimos calcular las prioridades.
          </p>
          <div className={panelEstilos.acciones}>
            <button type="button" onClick={() => void cargar()}>
              Reintentar
            </button>
          </div>
        </div>
      ) : null}

      {items && items.length === 0 && !error ? (
        <p className={panelEstilos.vacio}>Sin prioridades pendientes.</p>
      ) : null}

      {items && items.length > 0 ? (
        <ol className={estilos.lista}>
          {items.map((item) => (
            <li
              key={item.clave}
              className={
                item.critica ? `${estilos.item} ${estilos.critica}` : estilos.item
              }
            >
              <div className={estilos.texto}>
                <Link to={item.ruta} className={estilos.titulo}>
                  {item.titulo}
                </Link>
                <span className={panelEstilos.meta}>{item.motivo}</span>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      {!error && items && items.length > 0 ? (
        <div className={panelEstilos.acciones}>
          <button
            type="button"
            onClick={() => void cargar()}
            disabled={cargando}
          >
            Actualizar
          </button>
        </div>
      ) : null}

      <p className={panelEstilos.meta}>
        El orden lo calculan reglas del COE; la IA no decide prioridades, solo
        puede redactar el motivo.
      </p>

      {/* Región viva estable: existe antes de que cambie el estado. */}
      <span className={panelEstilos.sr} role="status" aria-live="polite">
        {anuncio}
      </span>
    </article>
  );
}
