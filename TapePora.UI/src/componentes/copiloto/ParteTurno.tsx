// Parte de turno del COE: un botón bajo demanda que arma un texto para leer
// al cambiar de turno. NUNCA pide nada al montar: cada clic es una llamada de IA
// y la cuota de OpenRouter es compartida.
// La IA redacta; si no está disponible, el backend responde con texto por reglas.

import { useEffect, useRef, useState } from "react";

import {
  obtenerParteTurno,
  type ParteTurno as DatosParteTurno,
} from "../../api/copiloto";
import { Boton } from "../ui";
// El disparador necesita aria-expanded/aria-controls y Boton no los expone:
// reusamos sus clases para que se vea igual que el resto del sistema.
import botonEstilos from "../ui/Boton.module.css";
import estilos from "./ParteTurno.module.css";

const MENSAJE_ERROR =
  "No pudimos armar el parte de turno. Probá de nuevo en un rato.";

type Ventana = 8 | 24;

export function ParteTurno() {
  const [abierto, setAbierto] = useState(false);
  const [ventana, setVentana] = useState<Ventana>(8);
  const [datos, setDatos] = useState<DatosParteTurno | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [estadoCopia, setEstadoCopia] = useState<"copiado" | "error" | null>(
    null,
  );

  // Cada pedido lleva un número: si llega una respuesta vieja, la ignoramos.
  const solicitudRef = useRef(0);
  const timerCopiaRef = useRef<number | null>(null);
  const botonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      if (timerCopiaRef.current !== null) {
        window.clearTimeout(timerCopiaRef.current);
      }
    };
  }, []);

  async function pedir(horas: Ventana) {
    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;
    setCargando(true);
    setError(false);
    setEstadoCopia(null);

    try {
      const respuesta = await obtenerParteTurno(horas);
      if (solicitudRef.current !== solicitud) return;
      setDatos(respuesta);
    } catch {
      if (solicitudRef.current !== solicitud) return;
      setDatos(null);
      setError(true);
    } finally {
      if (solicitudRef.current === solicitud) setCargando(false);
    }
  }

  function alternar() {
    if (abierto) {
      setAbierto(false);
      botonRef.current?.focus();
      return;
    }
    setAbierto(true);
    // si ya tenemos el parte de la ventana elegida, no gastamos otra llamada:
    // el operador puede pedir uno nuevo con "Actualizar".
    if (!datos) void pedir(ventana);
  }

  function cerrar() {
    setAbierto(false);
    botonRef.current?.focus();
  }

  function cambiarVentana(nueva: Ventana) {
    setVentana(nueva);
    void pedir(nueva);
  }

  async function copiar() {
    if (!datos) return;
    try {
      await navigator.clipboard.writeText(datos.texto);
      setEstadoCopia("copiado");
      if (timerCopiaRef.current !== null) {
        window.clearTimeout(timerCopiaRef.current);
      }
      // "Copiado" dura un par de segundos y vuelve a "Copiar".
      timerCopiaRef.current = window.setTimeout(() => {
        setEstadoCopia(null);
        timerCopiaRef.current = null;
      }, 2000);
    } catch {
      setEstadoCopia("error");
    }
  }

  const anuncio = cargando
    ? "Armando el parte de turno."
    : error
      ? MENSAJE_ERROR
      : datos
        ? "Parte de turno listo."
        : "";

  return (
    <div className={estilos.contenedor}>
      <button
        ref={botonRef}
        type="button"
        className={`${botonEstilos.boton} ${botonEstilos.secundario}`}
        aria-expanded={abierto}
        aria-controls="parte-turno-panel"
        onClick={alternar}
      >
        Parte de turno
      </button>

      {/* La sección queda montada (oculta) para que aria-controls siempre resuelva. */}
      <section
        id="parte-turno-panel"
        className={estilos.seccion}
        aria-labelledby="parte-turno-titulo"
        hidden={!abierto}
      >
        <div className={estilos.cabeceraSeccion}>
          <h2 id="parte-turno-titulo" className={estilos.tituloSeccion}>
            Parte de turno · últimas {ventana} h
          </h2>

          <div className={estilos.grupoVentana}>
            <label
              className={estilos.etiquetaVentana}
              htmlFor="parte-turno-ventana"
            >
              Ventana
            </label>
            <select
              id="parte-turno-ventana"
              className={estilos.selector}
              value={ventana}
              disabled={cargando}
              onChange={(evento) =>
                cambiarVentana(Number(evento.target.value) as Ventana)
              }
            >
              <option value={8}>8 h</option>
              <option value={24}>24 h</option>
            </select>
          </div>

          <Boton variante="secundario" onClick={cerrar}>
            Cerrar
          </Boton>
        </div>

        {cargando ? (
          <p className={estilos.estado}>Armando el parte de turno…</p>
        ) : null}

        {!cargando && error ? (
          <div className={estilos.bloqueError}>
            <p className={estilos.error}>{MENSAJE_ERROR}</p>
            <Boton variante="secundario" onClick={() => void pedir(ventana)}>
              Reintentar
            </Boton>
          </div>
        ) : null}

        {!cargando && !error && datos ? (
          <>
            <dl className={estilos.datos}>
              <div className={estilos.dato}>
                <dt>Reportes</dt>
                <dd>{datos.total}</dd>
              </div>
              <div className={estilos.dato}>
                <dt>Críticos</dt>
                <dd>{datos.criticos}</dd>
              </div>
              <div className={estilos.dato}>
                <dt>Sin clasificar</dt>
                <dd>{datos.sinClasificar}</dd>
              </div>
              <div className={estilos.dato}>
                <dt>Zonas vigentes</dt>
                <dd>{datos.zonasVigentes}</dd>
              </div>
              <div className={estilos.dato}>
                <dt>Tareas abiertas</dt>
                <dd>{datos.tareasAbiertas}</dd>
              </div>
              <div className={estilos.dato}>
                <dt>Sin asignar</dt>
                <dd>{datos.tareasSinAsignar}</dd>
              </div>
            </dl>

            <p className={estilos.texto}>{datos.texto}</p>

            {datos.generadoPorIa ? null : (
              <p className={estilos.nota}>
                Redactado por reglas porque la IA no está disponible.
              </p>
            )}

            <div className={estilos.pie}>
              <Boton variante="secundario" onClick={() => void copiar()}>
                {estadoCopia === "copiado" ? "Copiado" : "Copiar"}
              </Boton>
              <Boton
                variante="secundario"
                onClick={() => void pedir(ventana)}
                disabled={cargando}
              >
                Actualizar
              </Boton>
              {estadoCopia === "error" ? (
                <p className={estilos.errorCopia}>
                  No pudimos copiar el texto. Seleccionalo y copialo a mano.
                </p>
              ) : null}
              <span
                className={estilos.soloLectores}
                role="status"
                aria-live="polite"
              >
                {estadoCopia === "copiado"
                  ? "Texto del parte copiado."
                  : estadoCopia === "error"
                    ? "No pudimos copiar el texto."
                    : ""}
              </span>
            </div>
          </>
        ) : null}
      </section>

      {/* Región viva estable: existe antes de que cambie el estado. */}
      <span className={estilos.soloLectores} role="status" aria-live="polite">
        {anuncio}
      </span>
    </div>
  );
}
