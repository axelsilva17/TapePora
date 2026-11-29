import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { numeroReporte } from "../api/reportes";
import { obtenerTareas, type TareaDto } from "../api/tareas";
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

export function Tareas() {
  const navigate = useNavigate();
  const [tareas, setTareas] = useState<TareaDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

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
                        className={estilos.fila}
                        onClick={() => navigate(`/tareas/${tarea.id}`)}
                        onKeyDown={(evento) => {
                          if (evento.key === "Enter" || evento.key === " ") {
                            evento.preventDefault();
                            navigate(`/tareas/${tarea.id}`);
                          }
                        }}
                        tabIndex={0}
                        role="link"
                        aria-label={`Ver detalle de ${numeroReporte(tarea.reporteNumero)}`}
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
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
