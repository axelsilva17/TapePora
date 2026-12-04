// Prioridades del turno: contenido de la pestaña "Situación" del copiloto.
// El orden lo calculan reglas del COE (sin IA): qué atender primero y por qué.
// La explicación con IA se suma cuando el backend exponga ese dato.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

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

type Prioridad = {
  clave: string;
  titulo: string;
  motivo: string;
  critica: boolean;
  ruta: string;
  peso: number;
  desde: number;
};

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
function calcular(reportes: Reporte[], tareas: TareaDto[]): Prioridad[] {
  const prioridades: Prioridad[] = [];

  for (const reporte of reportes) {
    if (reporte.tareaId) continue;
    const critica = reporte.nivel === "NoSePuedePasar";
    prioridades.push({
      clave: `reporte-${reporte.id}`,
      titulo: `${numeroReporte(reporte.numero)} · ${nivelTexto(reporte.nivel)}`,
      motivo: `Sin tarea asignada · espera ${esperaTexto(reporte.createdAt)}`,
      critica,
      ruta: `/reportes/${reporte.id}`,
      peso: critica ? 0 : 2,
      desde: fechaMs(reporte.createdAt),
    });
  }

  for (const tarea of tareas) {
    if (tarea.estado === "Resuelto" || tarea.cuadrillaId) continue;
    prioridades.push({
      clave: `tarea-${tarea.id}`,
      titulo: `Tarea de ${numeroReporte(tarea.reporteNumero)}`,
      motivo: `Sin cuadrilla · espera ${esperaTexto(tarea.createdAt)}`,
      critica: false,
      ruta: `/tareas/${tarea.id}`,
      peso: 1,
      desde: fechaMs(tarea.createdAt),
    });
  }

  return prioridades
    .sort((a, b) => a.peso - b.peso || a.desde - b.desde)
    .slice(0, MAXIMA);
}

export function PrioridadesTurno({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<Prioridad[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  // Cada pedido lleva un número: si llega una respuesta vieja, la ignoramos.
  const solicitudRef = useRef(0);
  // La pestaña es el disparador: calculamos una sola vez por montaje.
  const yaPedidoRef = useRef(false);

  async function cargar() {
    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;
    setCargando(true);
    setError(false);

    try {
      const [reportes, tareas] = await Promise.allSettled([
        obtenerReportes(),
        obtenerTareas(),
      ]);
      if (solicitudRef.current !== solicitud) return;

      // Si fallan las dos fuentes no hay nada que ordenar: mostramos el error.
      if (reportes.status === "rejected" && tareas.status === "rejected") {
        setError(true);
        return;
      }

      setItems(
        calcular(
          reportes.status === "fulfilled" ? reportes.value : [],
          tareas.status === "fulfilled" ? tareas.value : [],
        ),
      );
    } catch {
      if (solicitudRef.current === solicitud) setError(true);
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
    <article className={panelEstilos.tarjeta}>
      <span className={panelEstilos.tipo}>Prioridades del turno</span>

      {cargando ? (
        <p className={panelEstilos.meta} role="status" aria-live="polite">
          Calculando prioridades…
        </p>
      ) : null}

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
        Orden calculado con reglas del COE; la explicación con IA todavía no está
        disponible.
      </p>

      {/* Región viva estable: existe antes de que cambie el estado. */}
      <span className={panelEstilos.sr} role="status" aria-live="polite">
        {anuncio}
      </span>
    </article>
  );
}
