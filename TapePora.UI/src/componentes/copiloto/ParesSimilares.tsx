// Casi-duplicados: reportes que podrían ser el mismo hecho aunque no caigan
// en la regla de 50 m / 2 h. La IA solo PROPONE pares; el operador decide.
// Igual que el parte de turno: nada se pide al montar, todo es bajo demanda.

import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { obtenerParesSimilares, type ParSimilar } from "../../api/copiloto";
import { Boton, Tarjeta } from "../ui";
import estilos from "./ParesSimilares.module.css";

const MENSAJE_ERROR =
  "No pudimos buscar parecidos. Probá de nuevo en un rato.";

function clavePar(par: ParSimilar): string {
  return `${par.reporteAId}|${par.reporteBId}`;
}

export function ParesSimilares() {
  const [pares, setPares] = useState<ParSimilar[] | null>(null);
  const [descartados, setDescartados] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const solicitudRef = useRef(0);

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

  function descartar(par: ParSimilar) {
    setDescartados((actual) =>
      actual.includes(clavePar(par)) ? actual : [...actual, clavePar(par)],
    );
  }

  const visibles = pares
    ? pares.filter((par) => !descartados.includes(clavePar(par)))
    : [];

  const anuncio = cargando
    ? "Buscando parecidos…"
    : error
      ? MENSAJE_ERROR
      : pares === null
        ? ""
        : visibles.length === 0
          ? "No encontramos parecidos."
          : `${visibles.length} ${visibles.length === 1 ? "par" : "pares"} para revisar.`;

  return (
    <div className={estilos.contenedor}>
      <div className={estilos.barra}>
        <Boton variante="secundario" onClick={() => void buscar()} disabled={cargando}>
          Buscar parecidos
        </Boton>
        <p className={estilos.ayuda}>La IA propone; vos decidís.</p>
      </div>

      {cargando ? (
        <p className={estilos.estado}>Buscando parecidos…</p>
      ) : null}

      {!cargando && error ? (
        <div className={estilos.bloqueError}>
          <p className={estilos.error}>{MENSAJE_ERROR}</p>
          <Boton variante="secundario" onClick={() => void buscar()}>
            Reintentar
          </Boton>
        </div>
      ) : null}

      {!cargando && !error && pares !== null && pares.length === 0 ? (
        <p className={estilos.vacio}>
          No encontramos parecidos fuera de los duplicados que ya detectamos.
        </p>
      ) : null}

      {!cargando && !error && pares !== null && pares.length > 0 && visibles.length === 0 ? (
        <p className={estilos.vacio}>
          No quedan pares por revisar en esta búsqueda.
        </p>
      ) : null}

      {!cargando && !error && visibles.length > 0 ? (
        <ul className={estilos.lista} aria-label="Pares de reportes parecidos">
          {visibles.map((par) => (
            <li key={clavePar(par)}>
              <Tarjeta className={estilos.par}>
                <p className={estilos.motivo}>{par.motivo}</p>
                <div className={estilos.metaFila}>
                  <span className={estilos.distancia}>
                    a {Math.round(par.distanciaMetros)} m
                  </span>
                  <div className={estilos.enlaces}>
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
                    <Boton
                      variante="secundario"
                      onClick={() => descartar(par)}
                    >
                      Descartar
                    </Boton>
                  </div>
                </div>
              </Tarjeta>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Región viva estable: existe antes de que cambie el estado. */}
      <span className={estilos.soloLectores} role="status" aria-live="polite">
        {anuncio}
      </span>
    </div>
  );
}
