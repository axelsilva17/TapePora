import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { obtenerBorradorTarea } from "../../api/copiloto";
import { obtenerCuadrillas, type CuadrillaDto } from "../../api/cuadrillas";
import {
  numeroReporte,
  ubicacionReporte,
  actualizarClasificacionReporte,
  type Reporte,
} from "../../api/reportes";
import {
  coordenadasReporte,
  direccionReporte,
} from "./UbicacionReporte";
import { crearTarea, type TareaDto } from "../../api/tareas";
import { crearZonaCortada } from "../../api/zonas";
import {
  AreaTexto,
  BannerInfo,
  Boton,
  Campo,
  Entrada,
  FotoReporte,
  type ClasificacionValor,
} from "../ui";
import estilos from "./ReporteWorkspacePanel.module.css";

const CLASIFICACIONES: ClasificacionValor[] = [
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

// Mismo estado = mismo color que en la lista (semáforo solo para clasificación).
const colorNivel: Record<ClasificacionValor, keyof typeof estilos> = {
  "Se puede pasar": "nivelTransitable",
  "Precaución": "nivelPrecaucion",
  "No se puede pasar": "nivelCortada",
};

function nivelUiDe(nivel: string): ClasificacionValor | null {
  if (nivel === "SePuedePasar") return "Se puede pasar";
  if (nivel === "Precaucion") return "Precaución";
  if (nivel === "NoSePuedePasar") return "No se puede pasar";
  return null;
}

export function ReporteWorkspacePanel({
  reporte,
  onCambiarReporte,
  onCrearTarea,
  mostrarFicha = true,
}: {
  reporte: Reporte | null;
  onCambiarReporte: (reporte: Reporte) => void;
  onCrearTarea: (reporteId: string, tarea: TareaDto) => void;
  /** La página de detalle ya muestra foto y comentario en grande: ahí sobra. */
  mostrarFicha?: boolean;
}) {
  const [nivelElegido, setNivelElegido] = useState<ClasificacionValor | null>(
    null,
  );
  const [descripcion, setDescripcion] = useState("");
  const [instrucciones, setInstrucciones] = useState("");
  const [cuadrillaId, setCuadrillaId] = useState("");
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [zonaDescripcion, setZonaDescripcion] = useState("");
  const [zonaCreada, setZonaCreada] = useState(false);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState(false);

  const idReporte = reporte?.id ?? null;

  useEffect(() => {
    obtenerCuadrillas()
      .then(setCuadrillas)
      .catch(() => setCuadrillas([]));
  }, []);

  // Al cambiar de reporte se limpia todo lo cargado: nada queda pegado de otro.
  useEffect(() => {
    setNivelElegido(reporte ? nivelUiDe(reporte.nivel) : null);
    setDescripcion("");
    setInstrucciones("");
    setCuadrillaId("");
    setZonaDescripcion("");
    setZonaCreada(false);
    setMensaje(null);
    setMensajeError(false);
  }, [idReporte]);

  if (!reporte) return null;

  const datos = reporte;
  const nivelActual = nivelUiDe(datos.nivel);
  // La zona cortada es sobre todo relevante cuando no se puede pasar.
  const esNoSePuedePasar =
    nivelActual === "No se puede pasar" || nivelElegido === "No se puede pasar";
  const cambioClasificacion =
    nivelElegido !== null && nivelElegido !== nivelActual;
  const tareaPendiente =
    !datos.tareaId &&
    Boolean(descripcion.trim() || instrucciones.trim() || cuadrillaId);
  const zonaPendiente =
    !datos.zonaCortadaId && !zonaCreada && Boolean(zonaDescripcion.trim());
  const hayCambios = cambioClasificacion || tareaPendiente || zonaPendiente;

  function marcarCambio() {
    if (mensaje) setMensaje(null);
  }

  async function sugerirBorrador() {
    setSugiriendo(true);
    setMensaje(null);
    try {
      const borrador = await obtenerBorradorTarea(datos.id);
      setDescripcion(borrador.titulo);
      setInstrucciones(borrador.instrucciones);
      setMensaje(
        `Borrador sugerido (${borrador.prioridad}). Revisalo antes de guardar.`,
      );
      setMensajeError(false);
    } catch {
      setMensaje("Tiky no está disponible.");
      setMensajeError(true);
    } finally {
      setSugiriendo(false);
    }
  }

  async function guardar() {
    if (guardando) return;

    if (!hayCambios) {
      setMensaje("No hay cambios para guardar.");
      setMensajeError(false);
      return;
    }

    setGuardando(true);
    setMensaje(null);
    const fallas: string[] = [];
    let guardadoAlgo = false;

    if (cambioClasificacion && nivelElegido) {
      try {
        const actualizado = await actualizarClasificacionReporte(
          datos.id,
          nivelElegido,
        );
        onCambiarReporte(actualizado);
        guardadoAlgo = true;
      } catch {
        fallas.push("la clasificación");
      }
    }

    if (tareaPendiente) {
      try {
        const tarea = await crearTarea({
          reporteId: datos.id,
          descripcion: descripcion.trim() || null,
          instrucciones: instrucciones.trim() || null,
          cuadrillaId: cuadrillaId || null,
        });
        onCrearTarea(datos.id, tarea);
        setDescripcion("");
        setInstrucciones("");
        setCuadrillaId("");
        guardadoAlgo = true;
      } catch {
        fallas.push("la tarea");
      }
    }

    if (zonaPendiente) {
      if (datos.lat == null || datos.lng == null) {
        fallas.push("la zona cortada (el reporte no tiene coordenadas reales)");
      } else {
        try {
          await crearZonaCortada({
            descripcion:
              zonaDescripcion.trim() ||
              `Zona cortada - ${ubicacionReporte(datos)}`,
            direccion: datos.direccion ?? null,
            lat: datos.lat,
            lng: datos.lng,
            reporteId: datos.id,
          });
          setZonaCreada(true);
          setZonaDescripcion("");
          guardadoAlgo = true;
        } catch {
          fallas.push("la zona cortada");
        }
      }
    }

    setGuardando(false);

    if (fallas.length === 0) {
      setMensaje("Guardado con éxito");
      setMensajeError(false);
    } else if (guardadoAlgo) {
      setMensaje(`Se guardó el resto, pero falló ${fallas.join(" y ")}.`);
      setMensajeError(true);
    } else {
      setMensaje(`No se pudo guardar ${fallas.join(" y ")}.`);
      setMensajeError(true);
    }
  }

  return (
    <aside className={estilos.workspace} aria-label="Operaciones del reporte">
      {mostrarFicha ? (
        <>
          <header className={estilos.encabezado}>
            <div>
              <span className={estilos.numero}>
                {numeroReporte(datos.numero)}
              </span>
              {/* Título: ID o dirección, nunca coordenadas. */}
              <h2 className={estilos.titulo}>{direccionReporte(datos)}</h2>
            </div>
          </header>

          {/* "Sin comentario" se oculta cuando no hay texto. */}
          {datos.descripcion?.trim() ? (
            <p className={estilos.descripcion}>{datos.descripcion.trim()}</p>
          ) : null}

          <div className={estilos.media}>
            {datos.fotoUrl ? (
              <FotoReporte src={datos.fotoUrl} alt="Foto del reporte" />
            ) : (
              <p className={estilos.sinFoto}>Sin foto disponible</p>
            )}
          </div>
        </>
      ) : (
        <h2 className={estilos.tituloPanel}>Operaciones del reporte</h2>
      )}

      <section className={estilos.seccion}>
        <h3 className={estilos.subtitulo} id="clasificacion-titulo">Clasificación</h3>
        <div
          className={estilos.clasificaciones}
          role="group"
          aria-labelledby="clasificacion-titulo"
        >
          {CLASIFICACIONES.map((c) => (
            <Boton
              key={c}
              variante={nivelElegido === c ? "primario" : "secundario"}
              ariaPressed={nivelElegido === c}
              className={
                nivelElegido === c ? estilos[colorNivel[c]] : undefined
              }
              onClick={() => {
                setNivelElegido(c);
                marcarCambio();
              }}
            >
              {c}
            </Boton>
          ))}
        </div>
        {/* No se repite la clasificación: los botones muestran cuál está elegida. */}
        {!nivelActual && !nivelElegido ? (
          <p className={estilos.pista}>Sin clasificar todavía.</p>
        ) : null}
        {cambioClasificacion ? (
          <p className={estilos.cambio}>Cambio sin guardar</p>
        ) : null}
      </section>

      <section className={estilos.seccion}>
        <h3 className={estilos.subtitulo}>Tarea</h3>
        {datos.tareaId ? (
          // Copy claro: no se mezcla "Libre" de tarea con estado de cuadrilla.
          <Link className={estilos.enlaceTexto} to={`/tareas/${datos.tareaId}`}>
            Ver tarea
          </Link>
        ) : (
          <div className={estilos.form}>
            <Boton
              variante="secundario"
              disabled={sugiriendo}
              onClick={sugerirBorrador}
            >
              {sugiriendo ? "Sugiriendo…" : "Sugerir borrador"}
            </Boton>
            <Campo etiqueta="Descripción" htmlFor={`desc-${datos.id}`}>
              <Entrada
                id={`desc-${datos.id}`}
                value={descripcion}
                onChange={(e) => {
                  setDescripcion(e.target.value);
                  marcarCambio();
                }}
                placeholder="Descripción"
              />
            </Campo>
            <Campo etiqueta="Instrucciones" htmlFor={`inst-${datos.id}`}>
              <AreaTexto
                id={`inst-${datos.id}`}
                value={instrucciones}
                onChange={(e) => {
                  setInstrucciones(e.target.value);
                  marcarCambio();
                }}
                placeholder="Instrucciones"
              />
            </Campo>
            <Campo etiqueta="Cuadrilla" htmlFor={`cuadrilla-${datos.id}`}>
              <select
                id={`cuadrilla-${datos.id}`}
                className={estilos.select}
                value={cuadrillaId}
                onChange={(e) => {
                  setCuadrillaId(e.target.value);
                  marcarCambio();
                }}
              >
                <option value="">Sin asignar</option>
                {cuadrillas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <p className={estilos.pista}>La tarea se crea al guardar.</p>
          </div>
        )}
      </section>

      {/* Zona cortada en desplegable, cerrado por defecto; se destaca cuando no se puede pasar. */}
      <details
        className={
          esNoSePuedePasar
            ? `${estilos.seccion} ${estilos.detalle} ${estilos.zonaProminente}`
            : `${estilos.seccion} ${estilos.detalle}`
        }
        open={esNoSePuedePasar}
      >
        <summary className={estilos.summary}>Zona cortada</summary>
        {datos.zonaCortadaId || zonaCreada ? (
          <p className={estilos.meta}>Reporte vinculado a zona cortada.</p>
        ) : (
          <div className={estilos.form}>
            <Campo
              etiqueta="Descripción zona cortada"
              htmlFor={`zona-${datos.id}`}
            >
              <Entrada
                id={`zona-${datos.id}`}
                value={zonaDescripcion}
                onChange={(e) => {
                  setZonaDescripcion(e.target.value);
                  marcarCambio();
                }}
                placeholder="Descripción zona cortada"
              />
            </Campo>
            <p className={estilos.pista}>
              {datos.lat == null || datos.lng == null
                ? "El reporte no tiene coordenadas reales: no se puede crear la zona."
                : "La zona se crea al guardar."}
            </p>
          </div>
        )}
        <Link className={estilos.enlaceTexto} to="/zonas-cortadas">
          Ver zonas cortadas
        </Link>
      </details>

      {mostrarFicha ? (
        <section className={estilos.seccion}>
          <h3 className={estilos.subtitulo}>Ubicación</h3>
          {/* Coordenadas una sola vez; la dirección va en el título. */}
          <p className={estilos.meta}>
            {coordenadasReporte(datos) ?? "Sin coordenadas"}
          </p>
          {/* llevo al mapa del COE ("/") diciéndole QUÉ reporte mostrar: /?reporte=<id>.
              Antes iba a "/mapa", que es el mapa del INVITADO (sin reportes).
              Como acción secundaria va como enlace de texto: el botón es Guardar. */}
          <Link className={estilos.enlaceTexto} to={`/?reporte=${datos.id}`}>
            Ver en mapa
          </Link>
        </section>
      ) : null}

      <BannerInfo titulo="COE confirma">
        La IA sugiere; vos revisás y confirmás con Guardar.
      </BannerInfo>

      <footer className={estilos.pie}>
        {mensaje ? (
          <p
            className={
              mensajeError
                ? `${estilos.mensaje} ${estilos.mensajeError}`
                : estilos.mensaje
            }
            role="status"
          >
            {mensaje}
          </p>
        ) : (
          <p className={estilos.pista}>
            {hayCambios ? "Hay cambios sin guardar." : "Todo guardado."}
          </p>
        )}
        <Boton anchoCompleto disabled={guardando} onClick={guardar}>
          {guardando ? "Guardando…" : "Guardar"}
        </Boton>
      </footer>
    </aside>
  );
}
