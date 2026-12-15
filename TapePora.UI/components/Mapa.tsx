"use client";

import {
  Circle,
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useRefrescoEnVivo, DEFAULT_LIVE_REFRESH_MS } from "@/hooks/useRefrescoEnVivo";
// el tipo del punto de Leaflet (el que tiene .openPopup()); le cambio el nombre para que no choque con el componente
import type { CircleMarker as CircleMarkerLeaflet } from "leaflet";
import { useSearchParams } from "next/navigation";

import { AjustarMapa } from "@/components/AjustarMapa";
// los puntos de la cuadra guardados con la zona (los resuelve el backend una sola vez)
import { puntosDeCuadra } from "@/lib/zonas";
import type { ZonaCortadaPublica } from "@/lib/types";

import "leaflet/dist/leaflet.css";

const CENTRO_CORRIENTES: [number, number] = [-27.4692, -58.8306];
const ZOOM_INICIAL = 14;

const COLOR_POR_NIVEL: Record<string, string> = {
  "Se puede pasar": "#087D46",
  Precaución: "#F9AA28",
  "No se puede pasar": "#D93025",
};
const NIVELES = ["Se puede pasar", "Precaución", "No se puede pasar"];
const COLOR_ZONA_CORTADA = "#7B1FA2";
const COLOR_SUGERENCIA_ZONA = "#0E7C86";

const NIVEL_DEL_BACKEND: Record<string, { texto: string; color: string }> = {
  SePuedePasar: {
    texto: "Se puede pasar",
    color: COLOR_POR_NIVEL["Se puede pasar"],
  },
  Precaucion: { texto: "Precaución", color: COLOR_POR_NIVEL["Precaución"] },
  NoSePuedePasar: {
    texto: "No se puede pasar",
    color: COLOR_POR_NIVEL["No se puede pasar"],
  },
  SinClasificar: { texto: "Sin clasificar", color: "#9AA0A6" },
};

function nivelMeta(nivel?: string | null): { texto: string; color: string } {
  return NIVEL_DEL_BACKEND[nivel ?? ""] ?? NIVEL_DEL_BACKEND.SinClasificar;
}

interface ReporteMapa {
  id?: string;
  lat: number | null;
  lng: number | null;
  nivel?: string | null;
  descripcion?: string | null;
  direccion?: string | null;
  numero?: number | null;
  fotoUrl?: string | null; // dirección de la foto, ej: "/fotos/abc.jpg"
  createdAt?: string; // cuándo se creó (la fecha llega como texto)
}
interface ZonaCortadaSugerida {
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  reporteIds: string[];
  mensaje: string;
}
interface Cuadra {
  calle: string | null;
  puntos: [number, number][];
}

// Una zona cortada en el mapa. La cuadra viene GUARDADA con la zona (el backend la resolvió
// una sola vez al crearla): se dibuja la línea de entrada, sin pasar antes por el círculo.
// Solo las zonas viejas, que no traen puntos, le preguntan al backend (/api/mapa/cuadra) y
// mientras tanto muestran el círculo.
function ZonaCortadaEnMapa({ zona }: { zona: ZonaCortadaPublica }) {
  // los puntos guardados no cambian mientras se mira el mapa: se leen una vez por zona
  const guardados = useMemo(() => puntosDeCuadra(zona.puntos), [zona.puntos]);
  const tieneGuardados = guardados !== null;
  // respaldo: la cuadra que se pide al backend cuando la zona no trae puntos (filas viejas)
  const [cuadraResuelta, setCuadraResuelta] = useState<Cuadra | null>(null);

  useEffect(() => {
    if (tieneGuardados) return; // ya la tenemos guardada: no se pregunta nada

    let activo = true;
    fetch(`/api/mapa/cuadra?lat=${zona.lat}&lng=${zona.lng}`, {
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((encontrada: Cuadra) => {
        if (
          activo &&
          Array.isArray(encontrada.puntos) &&
          encontrada.puntos.length >= 2
        )
          setCuadraResuelta(encontrada);
      })
      .catch(() => {
        /* sin Cuadra queda el círculo */
      });
    return () => {
      activo = false;
    };
  }, [zona.lat, zona.lng, tieneGuardados]);

  // la geometría guardada gana siempre; si la zona no tiene, uso la del respaldo
  const puntos =
    guardados ??
    (cuadraResuelta ? puntosDeCuadra(cuadraResuelta.puntos) : null);
  const calle = zona.nombreCalle ?? cuadraResuelta?.calle ?? null;

  const ventanita = (
    <Popup>
      <strong>Zona cortada</strong>
      <br />
      {calle ?? zona.direccion?.trim() ?? "Sin dirección"}
      <br />
      {zona.descripcion}
    </Popup>
  );

  if (puntos) {
    return (
      <Polyline
        positions={puntos}
        pathOptions={{
          color: COLOR_ZONA_CORTADA,
          weight: 12,
          opacity: 0.85,
          lineCap: "butt",
        }}
      >
        {ventanita}
      </Polyline>
    );
  }
  return (
    <Circle
      center={[zona.lat, zona.lng]}
      radius={90}
      pathOptions={{
        color: COLOR_ZONA_CORTADA,
        fillColor: COLOR_ZONA_CORTADA,
        fillOpacity: 0.3,
        weight: 2,
      }}
    >
      {ventanita}
    </Circle>
  );
}

// En el celu el mapa ocupaba casi toda la pantalla y el dedo quedaba atrapado moviéndolo.
// Le saco el arrastre con un dedo: con un dedo se baja la página y con dos se mueve y se hace zoom.
function DosDedosEnCelular() {
  const map = useMap();
  useEffect(() => {
    const esTactil = window.matchMedia("(pointer: coarse)").matches;
    if (esTactil) map.dragging.disable();
  }, [map]);
  return null;
}

// Vuela hasta un punto y, si vengo de "Ver en mapa", abre el popup de ese reporte al llegar
function EnfocarReporte({
  punto,
  marcador,
  abrirPopup,
}: {
  punto: [number, number] | null;
  marcador: { current: CircleMarkerLeaflet | null };
  abrirPopup: boolean;
}) {
  const mapa = useMap();
  // separo latitud y longitud: son números, y React compara bien los números.
  // Antes vigilaba el array "punto", que se crea de nuevo cada vez que se dibuja la pantalla.
  // Por eso, con cada letra del buscador, el mapa volvía a volar al reporte
  const lat = punto?.[0];
  const lng = punto?.[1];

  useEffect(() => {
    if (lat === undefined || lng === undefined) return;

    // cuando el mapa termina de volar ("moveend"), abro el popup una sola vez
    const alLlegar = () => {
      if (abrirPopup) marcador.current?.openPopup();
    };
    mapa.once("moveend", alLlegar);
    mapa.flyTo([lat, lng], Math.max(mapa.getZoom(), 16));

    // si cambia el punto antes de llegar, dejo de esperar el anterior
    return () => {
      mapa.off("moveend", alLlegar);
    };
  }, [lat, lng, abrirPopup, marcador, mapa]);

  return null;
}

export default function Mapa({ publico = false }: { publico?: boolean }) {
  const [reportes, setReportes] = useState<ReporteMapa[]>([]);
  const [zonas, setZonas] = useState<ZonaCortadaPublica[]>([]);
  const [sugerencias, setSugerencias] = useState<ZonaCortadaSugerida[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [avisoRefresco, setAvisoRefresco] = useState<string | null>(null);
  // GPS + georef + punto manual
  const [puntoManual, setPuntoManual] = useState<[number, number] | null>(null);
  const [direccionBusqueda, setDireccionBusqueda] = useState("");
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const parametros = useSearchParams();
  const idReporteElegido = parametros.get("reporte");
  // "manija" para agarrar el punto del reporte elegido y abrirle el popup (arranca vacía)
  const marcadorElegido = useRef<CircleMarkerLeaflet | null>(null);

  // Reports and cut zones are what change minute to minute: load them together so a
  // silent refresh can reuse the exact same path as the first load.
  const cargarReportesYZonas = useCallback(
    async (silencioso: boolean): Promise<void> => {
      const pedirReportes = publico ? "/api/mapa/publico" : "/api/reportes";
      const [reportesOk, zonasOk] = await Promise.all([
        fetch(pedirReportes, { credentials: "include", cache: "no-store" })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((lista: unknown) => {
            setReportes(Array.isArray(lista) ? (lista as ReporteMapa[]) : []);
            return true;
          })
          .catch(() => {
            // Never blank the map on a failed refresh: keep the pins already drawn.
            if (!silencioso) {
              setReportes([]);
              setError("No se pudieron cargar los reportes.");
            }
            return false;
          }),
        fetch("/api/zonas/vigentes", { credentials: "include", cache: "no-store" })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
          .then((lista: unknown) => {
            setZonas(Array.isArray(lista) ? (lista as ZonaCortadaPublica[]) : []);
            return true;
          })
          .catch(() => {
            if (!silencioso) setZonas([]);
            return false;
          }),
      ]);

      if (silencioso) {
        setAvisoRefresco(
          reportesOk && zonasOk
            ? null
            : "No pudimos actualizar el mapa. Seguimos mostrando los últimos datos recibidos.",
        );
      }
    },
    [publico],
  );

  useEffect(() => {
    let activo = true;

    // sugerencias de zona cortada (IA); en público si falla no bloquea
    fetch("/api/copiloto/sugerir-zona-cortada", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((lista: unknown) => {
        if (activo)
          setSugerencias(
            Array.isArray(lista) ? (lista as ZonaCortadaSugerida[]) : [],
          );
      })
      .catch(() => {
        if (activo) setSugerencias([]);
      });

    return () => {
      activo = false;
    };
  }, []);

  // Live pins for whoever is watching the map: the COE home must not need a reload.
  // `inmediato` covers the first load, so mount and refresh share one code path.
  useRefrescoEnVivo(() => cargarReportesYZonas(true), DEFAULT_LIVE_REFRESH_MS, {
    inmediato: true,
  });

  const puntos = reportes.filter((r) => r.lat != null && r.lng != null);
  const zonasConCoord = zonas.filter((z) => z.lat != null && z.lng != null);

  let reporteElegido: ReporteMapa | null = null;
  if (idReporteElegido)
    reporteElegido = puntos.find((r) => r.id === idReporteElegido) ?? null;

  let puntoAEnfocar: [number, number] | null = null;
  if (puntoManual) puntoAEnfocar = puntoManual;
  else if (
    reporteElegido &&
    reporteElegido.lat != null &&
    reporteElegido.lng != null
  )
    puntoAEnfocar = [reporteElegido.lat, reporteElegido.lng];

  function usarGps() {
    if (!navigator.geolocation) {
      setError("Tu navegador no permite usar la ubicación.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setPuntoManual([posicion.coords.latitude, posicion.coords.longitude]);
      },
      () => setError("No pude obtener tu ubicación."),
    );
  }

  // true mientras se está creando la zona: apago el botón para que no se cree dos veces
  const [creandoZona, setCreandoZona] = useState(false);

  // crea la zona cortada oficial a partir de la sugerencia del copiloto
  async function crearZonaSugerida(sugerencia: ZonaCortadaSugerida) {
    setCreandoZona(true);
    setError(null);

    // función chiquita para no repetir la configuración del POST
    const enviar = async (url: string, datos: object) => {
      const respuesta = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify(datos),
      });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      return respuesta;
    };

    try {
      const [primerReporte, ...otrosReportes] = sugerencia.reporteIds ?? [];

      // 1) creo la zona, vinculada al primer reporte
      const respuesta = await enviar("/api/zonas", {
        descripcion: sugerencia.descripcion.trim() || "Zona cortada sugerida",
        direccion: sugerencia.direccion?.trim() || null,
        lat: sugerencia.lat,
        lng: sugerencia.lng,
        reporteId: primerReporte ?? null,
      });
      const zona = (await respuesta.json()) as ZonaCortadaPublica;

      // 2) la dibujo en el mapa y saco la sugerencia, porque ya se usó
      setZonas((actual) => [...actual, zona]);
      setSugerencias((actual) => actual.filter((s) => s !== sugerencia));

      // 3) le vinculo los demás reportes del grupo
      await Promise.all(
        otrosReportes.map((reporteId) =>
          enviar(`/api/zonas/${zona.id}/vincular`, {
            reporteId,
            tareaId: null,
          }),
        ),
      );
    } catch {
      setError("No se pudo crear la zona o vincular todos sus reportes.");
    } finally {
      setCreandoZona(false);
    }
  }

  async function buscarDireccion() {
    if (!direccionBusqueda.trim()) return;
    setBuscandoDireccion(true);
    try {
      const parametros = new URLSearchParams({
        direccion: direccionBusqueda.trim(),
        provincia: "corrientes",
        departamento: "capital",
        max: "1",
      });
      const respuesta = await fetch(
        `https://apis.datos.gob.ar/georef/api/direcciones?${parametros}`,
      );
      if (!respuesta.ok) throw new Error();
      const datos = (await respuesta.json()) as {
        direcciones?: {
          nomenclatura?: string;
          ubicacion?: { lat?: number | null; lon?: number | null };
        }[];
      };
      const primera = datos.direcciones?.[0];
      const lat = primera?.ubicacion?.lat;
      const lon = primera?.ubicacion?.lon;
      if (lat == null || lon == null) {
        setError("No encontré esa dirección.");
        return;
      }
      setPuntoManual([lat, lon]);
      setDireccionBusqueda(primera?.nomenclatura ?? direccionBusqueda);
    } catch {
      setError("No pude buscar la dirección.");
    } finally {
      setBuscandoDireccion(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}
      {avisoRefresco && (
        <p
          className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900"
          role="status"
        >
          {avisoRefresco}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="buscar-direccion" className="sr-only">
          Buscar dirección
        </label>
        <input
          id="buscar-direccion"
          value={direccionBusqueda}
          onChange={(e) => setDireccionBusqueda(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void buscarDireccion();
            }
          }}
          placeholder="Buscar dirección en Corrientes"
          className="min-w-0 flex-1 rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void buscarDireccion()}
          disabled={buscandoDireccion}
          className="rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60"
        >
          {buscandoDireccion ? "Buscando…" : "Buscar dirección"}
        </button>
        <button
          type="button"
          onClick={usarGps}
          className="rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm hover:bg-slate-100"
        >
          Usar GPS
        </button>
      </div>
      <p className="hidden text-xs text-[var(--color-texto-secundario)] pointer-coarse:block">
        Usá dos dedos para mover el mapa.
      </p>
      <div className="relative h-[70vh] min-h-[420px] w-full overflow-hidden rounded-lg border border-[var(--color-menta)]">
        <MapContainer
          center={CENTRO_CORRIENTES}
          zoom={ZOOM_INICIAL}
          className="h-full w-full"
          scrollWheelZoom
        >
          <DosDedosEnCelular />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {zonasConCoord.map((zona) => (
            <ZonaCortadaEnMapa key={zona.id} zona={zona} />
          ))}

          {puntos.map((reporte, indice) => {
            const meta = nivelMeta(reporte.nivel);
            const clave = reporte.id ?? `punto-${indice}`;
            return (
              <CircleMarker
                key={clave}
                center={[reporte.lat as number, reporte.lng as number]}
                // al reporte elegido le pongo la "manija" (ref) para poder abrirle el popup
                ref={
                  reporte.id === idReporteElegido ? marcadorElegido : undefined
                }
                // y lo dibujo más grande para que se note entre los demás
                radius={reporte.id === idReporteElegido ? 16 : 8}
                pathOptions={{
                  color: "#FFFFFF",
                  weight: 2,
                  fillColor: meta.color,
                  fillOpacity: 1,
                }}
              >
                <Popup>
                  {/* la foto del reporte, solo si tiene (el invitado no la recibe, así que no la ve) */}
                  {reporte.fotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={reporte.fotoUrl}
                      alt="Foto del reporte"
                      className="mb-2 block h-[130px] w-[200px] rounded-md object-cover"
                    />
                  )}
                  <strong>{meta.texto}</strong>
                  {/* cuándo llegó, en día y hora de Argentina (ej: "25/11, 20:06") */}
                  {reporte.createdAt && (
                    <>
                      {" · "}
                      {new Date(reporte.createdAt).toLocaleString("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </>
                  )}
                  {reporte.direccion && (
                    <>
                      <br />
                      {reporte.direccion}
                    </>
                  )}
                  {reporte.descripcion && (
                    <>
                      <br />
                      {reporte.descripcion}
                    </>
                  )}
                  {!publico && reporte.id && (
                    <>
                      <br />
                      <a href={`/reportes/${reporte.id}`}>Ver reporte</a>
                    </>
                  )}
                </Popup>
              </CircleMarker>
            );
          })}

          {sugerencias
            .filter((s) => s.lat != null && s.lng != null)
            .map((sugerencia, indice) => (
              <Circle
                key={`sugerencia-${(sugerencia.reporteIds ?? []).join("-") || indice}-${indice}`}
                center={[sugerencia.lat, sugerencia.lng]}
                radius={90}
                pathOptions={{
                  color: COLOR_SUGERENCIA_ZONA,
                  fillColor: COLOR_SUGERENCIA_ZONA,
                  fillOpacity: 0.06,
                  weight: 1,
                  dashArray: "4 4",
                }}
              >
                <Popup>
                  <strong>Zona sugerida por IA</strong>
                  <br />
                  {sugerencia.mensaje}
                  <br />
                  {sugerencia.descripcion}
                  {sugerencia.direccion && (
                    <>
                      <br />
                      {sugerencia.direccion}
                    </>
                  )}
                  <br />
                  {/* el copiloto sugiere, pero la zona la crea la persona del COE con este botón */}
                  <button
                    type="button"
                    disabled={creandoZona}
                    onClick={() => void crearZonaSugerida(sugerencia)}
                    className="tp-boton tp-boton-primario mt-2"
                  >
                    {creandoZona ? "Creando…" : "Crear zona cortada"}
                  </button>
                </Popup>
              </Circle>
            ))}

          {puntoManual && (
            <CircleMarker
              center={puntoManual}
              radius={10}
              pathOptions={{
                color: "#FFFFFF",
                weight: 2,
                fillColor: "#1A73E8",
                fillOpacity: 1,
              }}
            >
              <Popup>Punto elegido</Popup>
            </CircleMarker>
          )}

          {/* abro el popup solo si vengo de "Ver en mapa" (no cuando busco una dirección o uso el GPS) */}
          <EnfocarReporte
            punto={puntoAEnfocar}
            marcador={marcadorElegido}
            abrirPopup={puntoManual === null}
          />
          <AjustarMapa activo={!publico} />
        </MapContainer>

        {/* Leyenda */}
        <div className="absolute bottom-3 right-3 z-[1000] space-y-1 rounded-md bg-white/90 p-3 text-xs shadow">
          <p className="font-semibold">Nivel</p>
          {NIVELES.map((n) => {
            const color = COLOR_POR_NIVEL[n];
            return (
              <div key={n} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                {n}
              </div>
            );
          })}
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full bg-slate-400"
              aria-hidden="true"
            />
            Sin clasificar
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: COLOR_ZONA_CORTADA }}
              aria-hidden="true"
            />
            Zona cortada
          </div>
        </div>
      </div>
      {!publico && puntos.length === 0 && !error && (
        <p className="text-sm text-slate-500">
          No hay reportes con ubicación todavía.
        </p>
      )}
    </div>
  );
}
