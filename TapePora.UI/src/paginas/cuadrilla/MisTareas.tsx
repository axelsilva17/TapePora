import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { numeroReporte } from "../../api/reportes";
import { cambiarEstadoTarea, obtenerTareasMias, type TareaDto } from "../../api/tareas";
import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  EsqueletoPagina,
  EstadoTarea,
  Tarjeta,
  type EstadoTareaValor,
} from "../../componentes/ui";
import estilos from "./MisTareas.module.css";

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

function TarjetaTarea({
  tarea,
  onAvanzar,
  ocupada,
}: {
  tarea: TareaDto;
  onAvanzar: (id: string, estado: "EnCamino" | "Resuelto") => void;
  ocupada: boolean;
}) {
  const siguiente = tarea.estado === "Libre" ? "EnCamino" : tarea.estado === "EnCamino" ? "Resuelto" : null;
  return (
    <Tarjeta className={estilos.tarjetaTarea}>
      <p className={estilos.identificador}>{numeroReporte(tarea.reporteNumero)}</p>
      <h3 className={estilos.tituloTarea}>{tarea.descripcion}</h3>
      <div className={estilos.filaPildora}>
        <EstadoTarea estado={etiquetaEstado(tarea.estado)} />
      </div>
      {tarea.instrucciones ? <p className={estilos.ubicacion}>{tarea.instrucciones}</p> : null}
      <p className={estilos.meta}>Creada: {formatearFecha(tarea.createdAt)}</p>
      <div className={estilos.accionesTarea}>
        {siguiente ? (
          <Boton anchoCompleto onClick={() => onAvanzar(tarea.id, siguiente)} disabled={ocupada}>
            {siguiente === "EnCamino" ? "Marcar en camino" : "Marcar resuelta"}
          </Boton>
        ) : null}
        {/* Acción secundaria como enlace: un solo botón por tarjeta. */}
        <Link className={estilos.enlaceTexto} to={`/cuadrilla/tareas/${tarea.id}`}>
          Ver detalle
        </Link>
      </div>
    </Tarjeta>
  );
}

export function MisTareas() {
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [accionId, setAccionId] = useState<string | null>(null);

  async function avanzar(id: string, estado: "EnCamino" | "Resuelto") {
    if (accionId) return;
    setAccionId(id);
    try {
      const actualizada = await cambiarEstadoTarea(id, { estado, observacion: null });
      setTareas((actual) => actual.map((t) => (t.id === id ? actualizada : t)));
    } catch {
      setError("No se pudo actualizar la tarea. Intentá nuevamente.");
    } finally {
      setAccionId(null);
    }
  }

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);

    obtenerTareasMias()
      .then((lista) => {
        if (activo) setTareas(lista);
      })
      .catch(() => {
        if (!activo) return;
        setTareas([]);
        setError("No se pudieron cargar tus tareas. Intentá nuevamente.");
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [intento]);

  if (cargando) return <EsqueletoPagina variante="tarjetas" />;

  const pendientes = tareas.filter((tarea) => tarea.estado !== "Resuelto");
  const resueltas = tareas.filter((tarea) => tarea.estado === "Resuelto");

  return (
    <>
      <EncabezadoPagina titulo="Mis tareas" />

      <Tarjeta className={estilos.tarjetaCuadrilla}>
        <h2 className={estilos.tituloCuadrilla}>Tareas de tu cuadrilla</h2>
        <p className={estilos.descripcionCuadrilla}>
          Las tareas asignadas aparecen acá con su estado actual.
        </p>
      </Tarjeta>

      {error ? (
        <Tarjeta className={estilos.tarjetaCuadrilla}>
          <BannerInfo titulo="No se pudieron cargar tus tareas">
            {error}
          </BannerInfo>
          <Boton
            variante="secundario"
            onClick={() => setIntento((valor) => valor + 1)}
          >
            Reintentar
          </Boton>
        </Tarjeta>
      ) : tareas.length === 0 ? (
        <Tarjeta className={estilos.tarjetaCuadrilla}>
          <p className={estilos.tituloCuadrilla}>
            No hay tareas asignadas a tu cuadrilla
          </p>
          <p className={estilos.descripcionCuadrilla}>
            Cuando el centro de operaciones asigne una tarea, vas a verla en
            este listado.
          </p>
          <Boton variante="secundario" to="/cuadrilla/mi-perfil">
            Ir a mi perfil
          </Boton>
        </Tarjeta>
      ) : (
        <div className={estilos.grilla}>
          <section className={estilos.columna}>
            <h2 className={estilos.tituloColumna}>
              Pendientes ({pendientes.length})
            </h2>
            {pendientes.length === 0 ? (
              <p className={estilos.descripcionCuadrilla}>
                No hay tareas pendientes en este momento.
              </p>
            ) : (
              pendientes.map((tarea) => (
                <TarjetaTarea key={tarea.id} tarea={tarea} onAvanzar={avanzar} ocupada={accionId !== null} />
              ))
            )}
          </section>

          <section className={estilos.columna}>
            <h2 className={estilos.tituloColumna}>
              Resueltas ({resueltas.length})
            </h2>
            {resueltas.length === 0 ? (
              <p className={estilos.descripcionCuadrilla}>
                Todavía no hay tareas resueltas.
              </p>
            ) : (
              // Lo resuelto se atenúa: el foco queda en lo pendiente.
              <div className={estilos.listaAtenuada}>
                {resueltas.map((tarea) => (
                  <TarjetaTarea key={tarea.id} tarea={tarea} onAvanzar={avanzar} ocupada={accionId !== null} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <div className={estilos.pie}>
        <Boton variante="secundario" to="/cuadrilla/mi-perfil">
          Volver a mi perfil
        </Boton>
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no
          reemplaza a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    </>
  );
}
