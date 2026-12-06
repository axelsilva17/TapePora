import { useEffect, useState } from "react";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  EsqueletoPagina,
  Tarjeta,
} from "../componentes/ui";
import {
  levantarZonaCortada,
  obtenerZonas,
  type ZonaCortada,
} from "../api/zonas";
import estilos from "./ZonasCortadas.module.css";

// Fecha corta para filas parejas; la completa va en el tooltip.
function formatearFecha(iso: string | null): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";

  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatearFechaCompleta(iso: string | null): string {
  if (!iso) return "Sin fecha";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";

  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function etiquetaEstado(estado: string): string {
  return estado === "Levantado" ? "Levantada" : "Vigente";
}

export function ZonasCortadas() {
  const [zonas, setZonas] = useState<ZonaCortada[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [idLevantando, setIdLevantando] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);

    obtenerZonas()
      .then((lista) => {
        if (activo) setZonas(lista);
      })
      .catch(() => {
        if (!activo) return;
        setZonas([]);
        setError("No se pudieron cargar las zonas cortadas. Intentá nuevamente.");
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [intento]);

  async function manejarLevantar(zona: ZonaCortada) {
    if (!window.confirm("¿Marcar esta zona como levantada?")) return;

    setIdLevantando(zona.id);
    setErrorAccion(null);
    try {
      const actualizada = await levantarZonaCortada(zona.id);
      setZonas((actuales) =>
        actuales.map((item) => (item.id === zona.id ? actualizada : item)),
      );
    } catch {
      setErrorAccion("No se pudo levantar la zona. Intentá de nuevo.");
    } finally {
      setIdLevantando(null);
    }
  }

  if (cargando) return <EsqueletoPagina variante="tabla" />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Zonas cortadas"
          descripcion="Zonas oficiales confirmadas por el COE. La creación de una zona se inicia desde un reporte."
        />
      </div>

      <Tarjeta className={estilos.tablaCard}>
        <div className={estilos.cabeceraTarjeta}>
          <h2 className={estilos.tituloTarjeta}>Zonas registradas</h2>
          <Boton variante="secundario" to="/reportes">
            Crear desde un reporte
          </Boton>
        </div>

        {error ? (
          <div className={estilos.vacio}>
            <p className={estilos.vacioTitulo}>No se pudo cargar el listado</p>
            <p className={estilos.vacioTexto}>{error}</p>
            <Boton
              variante="secundario"
              onClick={() => setIntento((valor) => valor + 1)}
            >
              Reintentar
            </Boton>
          </div>
        ) : zonas.length === 0 ? (
          <div className={estilos.vacio}>
            <p className={estilos.vacioTitulo}>No hay zonas registradas</p>
            <p className={estilos.vacioTexto}>
              Cuando el COE confirme un corte desde un reporte, la zona aparecerá
              en este listado.
            </p>
          </div>
        ) : (
          <>
            {errorAccion ? (
              <p className={estilos.errorAccion} role="alert">
                {errorAccion}
              </p>
            ) : null}
            <div className={estilos.contenedorTabla}>
              <table className={estilos.tabla} aria-label="Zonas cortadas registradas">
                <thead>
                  <tr>
                    <th scope="col">Estado</th>
                    <th scope="col">Descripción</th>
                    <th scope="col">Dirección</th>
                    <th scope="col">Creada</th>
                    <th scope="col">Levantada</th>
                    <th scope="col">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {zonas.map((zona) => {
                    const vigente = etiquetaEstado(zona.estado) === "Vigente";
                    const levantando = idLevantando === zona.id;

                    return (
                      <tr key={zona.id}>
                        <td data-label="Estado">
                          <span
                            className={
                              vigente ? estilos.estadoVigente : estilos.estadoLevantada
                            }
                          >
                            {etiquetaEstado(zona.estado)}
                          </span>
                        </td>
                        <td data-label="Descripción">{zona.descripcion}</td>
                        <td data-label="Dirección">
                          {zona.direccion?.trim() || "Sin dirección"}
                        </td>
                        <td data-label="Creada">
                          <div className={estilos.meta}>
                            <span title={formatearFechaCompleta(zona.createdAt)}>
                              {formatearFecha(zona.createdAt)}
                            </span>
                            {zona.creadorNombreUsuario ? (
                              <span className={estilos.metaSecundaria}>
                                por {zona.creadorNombreUsuario}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td data-label="Levantada">
                          {zona.levantadoEn ? (
                            <div className={estilos.meta}>
                              <span
                                title={formatearFechaCompleta(zona.levantadoEn)}
                              >
                                {formatearFecha(zona.levantadoEn)}
                              </span>
                              {zona.levantadoPorNombreUsuario ? (
                                <span className={estilos.metaSecundaria}>
                                  por {zona.levantadoPorNombreUsuario}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td data-label="Acción">
                          {vigente ? (
                            <Boton
                              variante="secundario"
                              disabled={levantando}
                              onClick={() => manejarLevantar(zona)}
                            >
                              {levantando ? "Levantando..." : "Levantar"}
                            </Boton>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Tarjeta>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
