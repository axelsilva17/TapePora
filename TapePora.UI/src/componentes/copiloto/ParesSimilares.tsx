// Casi-duplicados: reportes que podrían ser el mismo hecho aunque no caigan
// en la regla de 50 m / 2 h. La IA solo PROPONE pares; el operador decide.
// La pestaña "Parecidos" es el disparador: nada se pide al montar ni en cada
// render, solo la primera vez que la pestaña se hace visible.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { obtenerParesSimilares, type ParSimilar } from "../../api/copiloto";
import panelEstilos from "./CopilotoOperativo.module.css";
import estilos from "./ParesSimilares.module.css";

const MENSAJE_ERROR =
  "No pudimos buscar parecidos. Probá de nuevo en un rato.";

function clavePar(par: ParSimilar): string {
  return `${par.reporteAId}|${par.reporteBId}`;
}

export function ParesSimilares({ visible }: { visible: boolean }) {
  const [pares, setPares] = useState<ParSimilar[] | null>(null);
  const [descartados, setDescartados] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const solicitudRef = useRef(0);
  // La pestaña es el disparador: pedimos una sola vez por montaje.
  const yaPedidoRef = useRef(false);

  async function buscar() {
    if (cargando) return;

    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;
    setCargando(true);
    setError(false);
    setDescartados([]);

    try {
      const respuesta = await obtenerParesSimilares(300, 6);
      if (solicitudRef.current !== solicitud) return;
      setPares(respuesta);
    } catch {
      if (solicitudRef.current !== solicitud) return;
      setPares(null);
      setError(true);
    } finally {
      if (solicitudRef.current === solicitud) setCargando(false);
    }
  }

  // Cambiar de pestaña no repite el pedido: el ref lo garantiza.
  useEffect(() => {
    if (!visible || yaPedidoRef.current) return;
    yaPedidoRef.current = true;
    void buscar();
    // Solo reacciona a la visibilidad de la pestaña, no a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  function descartar(par: ParSimilar) {
    setDescartados((actual) =>
      actual.includes(clavePar(par)) ? actual : [...actual, clavePar(par)],
    );
  }

  const visibles = pares
    ? pares.filter((par) => !descartados.includes(clavePar(par)))
    : [];

  // La carga se anuncia desde el propio párrafo visible (role="status").
  const anuncio = error
    ? MENSAJE_ERROR
    : pares === null
      ? ""
      : visibles.length === 0
        ? "No encontramos parecidos."
        : `${visibles.length} ${visibles.length === 1 ? "par" : "pares"} para revisar.`;

  if (!visible) return null;

  return (
    <div className={estilos.contenedor}>
      <p className={panelEstilos.meta}>La IA propone; vos decidís.</p>

      {cargando ? (
        <p className={panelEstilos.meta} role="status" aria-live="polite">
          Buscando parecidos…
        </p>
      ) : null}

      {!cargando && error ? (
        <div className={estilos.bloqueError}>
          <p className={panelEstilos.error}>{MENSAJE_ERROR}</p>
          <div className={panelEstilos.acciones}>
            <button type="button" onClick={() => void buscar()}>
              Reintentar
            </button>
          </div>
        </div>
      ) : null}

      {!cargando && !error && pares !== null && pares.length === 0 ? (
        <p className={panelEstilos.vacio}>
          No encontramos parecidos fuera de los duplicados que ya detectamos.
        </p>
      ) : null}

      {!cargando &&
      !error &&
      pares !== null &&
      pares.length > 0 &&
      visibles.length === 0 ? (
        <p className={panelEstilos.vacio}>
          No quedan pares por revisar en esta búsqueda.
        </p>
      ) : null}

      {!cargando && !error && visibles.length > 0 ? (
        <ul className={estilos.lista} aria-label="Pares de reportes parecidos">
          {visibles.map((par) => (
            <li key={clavePar(par)}>
              <article className={panelEstilos.tarjeta}>
                <p className={panelEstilos.motivo}>{par.motivo}</p>
                <span className={estilos.distancia}>
                  a {Math.round(par.distanciaMetros)} m
                </span>
                <div className={panelEstilos.acciones}>
                  <Link
                    className={estilos.enlace}
                    to={`/reportes/${par.reporteAId}`}
                    aria-label="Ver reporte A"
                  >
                    Ver reporte
                  </Link>
                  <Link
                    className={estilos.enlace}
                    to={`/reportes/${par.reporteBId}`}
                    aria-label="Ver reporte B"
                  >
                    Ver reporte
                  </Link>
                  <button type="button" onClick={() => descartar(par)}>
                    Descartar
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Región viva estable: existe antes de que cambie el estado. */}
      <span className={panelEstilos.sr} role="status" aria-live="polite">
        {anuncio}
      </span>
    </div>
  );
}
