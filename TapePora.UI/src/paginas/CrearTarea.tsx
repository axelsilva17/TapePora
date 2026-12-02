import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  nivelParaClasificacion,
  type DatosTareaDesdeReporte,
} from "../api/reportes";
import { obtenerCuadrillas, type CuadrillaDto } from "../api/cuadrillas";
import { obtenerBorradorTarea } from "../api/copiloto";
import { crearTarea } from "../api/tareas";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  AreaTexto,
  BannerInfo,
  Boton,
  Campo,
  Clasificacion,
  Entrada,
  FotoReporte,
  MapaZonaReporte,
  OpcionRadio,
  Tarjeta,
  type ClasificacionValor,
} from "../componentes/ui";
import estilos from "./CrearTarea.module.css";

const OPCIONES_CLASIFICACION: {
  valor: ClasificacionValor;
  descripcion: string;
}[] = [
  {
    valor: "Se puede pasar",
    descripcion: "Vía despejada, sin obstáculos para el tránsito.",
  },
  {
    valor: "Precaución",
    descripcion: "Se puede avanzar con cuidado; puede haber agua o residuos.",
  },
  {
    valor: "No se puede pasar",
    descripcion: "Corte total: la vía no es transitable.",
  },
];

export function CrearTarea() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const datosReporte = (state ?? null) as DatosTareaDesdeReporte | null;
  const tieneReporte =
    typeof datosReporte?.reporteId === "string" &&
    datosReporte.reporteId.length > 0;

  const [nivelElegido, setNivelElegido] = useState<ClasificacionValor | null>(
    nivelParaClasificacion(datosReporte?.nivel ?? null),
  );
  const [descripcion, setDescripcion] = useState("");
  const [instrucciones, setInstrucciones] = useState("");
  const [cuadrillaId, setCuadrillaId] = useState("");
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [cargandoCuadrillas, setCargandoCuadrillas] = useState(tieneReporte);
  const [errorCuadrillas, setErrorCuadrillas] = useState<string | null>(null);
  const [intentoCuadrillas, setIntentoCuadrillas] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [sugiriendoBorrador, setSugiriendoBorrador] = useState(false);
  const [mensajeBorrador, setMensajeBorrador] = useState<string | null>(null);

  useEffect(() => {
    if (!tieneReporte) return;
    let activo = true;
    setCargandoCuadrillas(true);
    setErrorCuadrillas(null);

    obtenerCuadrillas()
      .then((lista) => {
        if (activo) setCuadrillas(lista);
      })
      .catch(() => {
        if (!activo) return;
        setCuadrillas([]);
        setErrorCuadrillas(
          "El servidor no devolvió las cuadrillas activas. Intentá nuevamente.",
        );
      })
      .finally(() => {
        if (activo) setCargandoCuadrillas(false);
      });

    return () => {
      activo = false;
    };
  }, [tieneReporte, intentoCuadrillas]);

  async function sugerirBorrador() {
    if (!datosReporte || sugiriendoBorrador) return;
    setSugiriendoBorrador(true);
    setMensajeBorrador(null);

    try {
      const borrador = await obtenerBorradorTarea(datosReporte.reporteId);
      setDescripcion(borrador.titulo);
      setInstrucciones(borrador.instrucciones);
      setMensajeBorrador(`Borrador sugerido (${borrador.prioridad}). Revisalo antes de asignar.`);
    } catch {
      setMensajeBorrador("Tiky no está disponible.");
    } finally {
      setSugiriendoBorrador(false);
    }
  }

  async function confirmar() {
    if (!datosReporte || guardando) return;
    setGuardando(true);
    setErrorGuardado(null);

    try {
      await crearTarea({
        reporteId: datosReporte.reporteId,
        descripcion: descripcion.trim() || null,
        instrucciones: instrucciones.trim() || null,
        cuadrillaId: cuadrillaId || null,
      });
      navigate("/tareas");
    } catch {
      setErrorGuardado(
        "No se pudo guardar la tarea. Verificá los datos e intentá nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!tieneReporte || !datosReporte) {
    return (
      <>
        <div className={estilos.encabezado}>
          <EncabezadoPagina
            titulo="Crear y asignar tarea"
            descripcion="La asignación la decide el operador a partir de un reporte guardado."
          />
        </div>
        <Tarjeta className={estilos.vacio}>
          <p className={estilos.vacioTitulo}>No hay reporte seleccionado</p>
          <p className={estilos.vacioTexto}>
            Elegí un reporte guardado desde el listado para preparar una tarea.
          </p>
          <Boton to="/reportes">Volver a reportes</Boton>
        </Tarjeta>
      </>
    );
  }

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Crear y asignar tarea"
          descripcion="Revisá el reporte de origen, completá la tarea y, si querés, asignala a una cuadrilla activa."
        />
      </div>

      <div className={estilos.grilla}>
        <Tarjeta className={estilos.reporte}>
          <div className={estilos.cabeceraReporte}>
            <h2 className={estilos.tituloTarjeta}>
              Reporte de origen {datosReporte.identificador}
            </h2>
            {nivelElegido ? (
              <Clasificacion nivel={nivelElegido} />
            ) : (
              <span className={estilos.sinClasificar}>Sin clasificar</span>
            )}
          </div>
          {datosReporte.tareaId ? (
            <BannerInfo titulo="Este reporte ya tiene una tarea">
              Podés abrirla para ver su estado o reasignarla.{" "}
              <Boton variante="secundario" to={`/tareas/${datosReporte.tareaId}`}>Ver tarea</Boton>
            </BannerInfo>
          ) : null}

          <p className={estilos.direccion}>
            {datosReporte.direccion ?? "Sin dirección"}
          </p>

          {datosReporte.fotoUrl ? (
            <FotoReporte src={datosReporte.fotoUrl} alt="Foto del reporte" />
          ) : (
            <p className={estilos.sinFoto}>Sin foto disponible</p>
          )}

          <div className={estilos.comentario}>
            <p className={estilos.etiquetaComentario}>Comentario original</p>
            <p className={estilos.textoComentario}>
              {datosReporte.descripcion || "Sin comentario"}
            </p>
          </div>

          <fieldset className={estilos.grupoRadios}>
            <legend className={estilos.legenda}>Clasificación del reporte</legend>
            {OPCIONES_CLASIFICACION.map((opcion) => (
              <OpcionRadio
                key={opcion.valor}
                nombre="clasificacion-reporte"
                valor={opcion.valor}
                titulo={opcion.valor}
                descripcion={opcion.descripcion}
                seleccionado={nivelElegido === opcion.valor}
                onCambio={() => setNivelElegido(opcion.valor)}
              />
            ))}
          </fieldset>

          <p className={estilos.resumenClasificacion}>
            Nivel seleccionado: {nivelElegido ?? "Sin clasificar"}
          </p>
          <p className={estilos.nota}>
            La clasificación se elige solo en pantalla: este alta de tarea no la
            guarda en el servidor.
          </p>

          <MapaZonaReporte
            lat={datosReporte.lat}
            lng={datosReporte.lng}
            etiqueta={datosReporte.identificador ?? "Zona del reporte"}
          />

          <Boton
            variante="secundario"
            to={`/reportes/${datosReporte.reporteId}`}
            anchoCompleto
          >
            Consultar reporte completo
          </Boton>
        </Tarjeta>

        <Tarjeta className={estilos.formulario}>
          <div className={estilos.cabeceraTarea}>
            <h2 className={estilos.tituloTarjeta}>Datos de la tarea</h2>
          </div>

          <div className={estilos.campos}>
            <Boton variante="secundario" disabled={sugiriendoBorrador} onClick={sugerirBorrador}>
              {sugiriendoBorrador ? "Sugiriendo…" : "Sugerir borrador"}
            </Boton>
            {mensajeBorrador ? <p className={estilos.nota} role="status">{mensajeBorrador}</p> : null}

            <Campo etiqueta="Descripción" htmlFor="tarea-descripcion">
              <Entrada
                id="tarea-descripcion"
                placeholder="Si se deja vacía, se usa el comentario del reporte"
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
              />
            </Campo>

            <Campo etiqueta="Cuadrilla" htmlFor="tarea-cuadrilla">
              {cargandoCuadrillas ? (
                <p className={estilos.nota} role="status">
                  Cargando cuadrillas…
                </p>
              ) : errorCuadrillas ? (
                <div className={estilos.vacio}>
                  <BannerInfo titulo="No se pudieron cargar las cuadrillas">
                    {errorCuadrillas}
                  </BannerInfo>
                  <Boton
                    variante="secundario"
                    onClick={() => setIntentoCuadrillas((valor) => valor + 1)}
                  >
                    Reintentar
                  </Boton>
                </div>
              ) : cuadrillas.length === 0 ? (
                <p className={estilos.nota}>
                  No hay cuadrillas activas disponibles. Podés crear la tarea sin asignar y asignarla después desde el detalle.
                </p>
              ) : (
                <select
                  id="tarea-cuadrilla"
                  className={estilos.selectorCuadrilla}
                  value={cuadrillaId}
                  onChange={(evento) => setCuadrillaId(evento.target.value)}
                >
                  <option value="">Sin asignar por ahora</option>
                  {cuadrillas.map((cuadrilla) => (
                    <option key={cuadrilla.id} value={cuadrilla.id}>
                      {cuadrilla.nombre}
                    </option>
                  ))}
                </select>
              )}
            </Campo>

            <Campo
              etiqueta="Instrucciones para la cuadrilla"
              htmlFor="tarea-instrucciones"
            >
              <AreaTexto
                id="tarea-instrucciones"
                placeholder="Instrucciones para la cuadrilla"
                value={instrucciones}
                onChange={(evento) => setInstrucciones(evento.target.value)}
              />
            </Campo>
          </div>

          {errorGuardado ? (
            <BannerInfo titulo="No se pudo guardar la tarea">
              {errorGuardado}
            </BannerInfo>
          ) : null}

          <div className={estilos.acciones}>
            <Boton
              anchoCompleto
              disabled={cargandoCuadrillas || guardando}
              onClick={confirmar}
            >
              {guardando ? "Guardando…" : cuadrillaId ? "Confirmar asignación" : "Crear tarea sin asignar"}
            </Boton>
            <Boton variante="secundario" anchoCompleto to="/reportes">
              Volver a reportes
            </Boton>
          </div>
        </Tarjeta>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
