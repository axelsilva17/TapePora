"use client";

import { Circle, CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { AjustarMapa } from "@/components/AjustarMapa";

import "leaflet/dist/leaflet.css";

const CENTRO_CORRIENTES: [number, number] = [-27.4692, -58.8306];
const ZOOM_INICIAL = 14;

const COLOR_POR_NIVEL: Record<string, string> = { "Se puede pasar": "#087D46", Precaución: "#F9AA28", "No se puede pasar": "#D93025" };
const NIVELES = ["Se puede pasar", "Precaución", "No se puede pasar"];
const COLOR_ZONA_CORTADA = "#7B1FA2";
const COLOR_SUGERENCIA_ZONA = "#0E7C86";

const NIVEL_DEL_BACKEND: Record<string, { texto: string; color: string }> = {
  SePuedePasar: { texto: "Se puede pasar", color: COLOR_POR_NIVEL["Se puede pasar"] },
  Precaucion: { texto: "Precaución", color: COLOR_POR_NIVEL["Precaución"] },
  NoSePuedePasar: { texto: "No se puede pasar", color: COLOR_POR_NIVEL["No se puede pasar"] },
  SinClasificar: { texto: "Sin clasificar", color: "#9AA0A6" },
};

function nivelMeta(nivel?: string | null): { texto: string; color: string } { return NIVEL_DEL_BACKEND[nivel ?? ""] ?? NIVEL_DEL_BACKEND.SinClasificar; }

interface ReporteMapa { id?: string; lat: number | null; lng: number | null; nivel?: string | null; descripcion?: string | null; direccion?: string | null; numero?: number | null }
interface ZonaCortadaPublica { id: string; descripcion: string; direccion: string | null; lat: number; lng: number; createdAt?: string }
interface ZonaCortadaSugerida { descripcion: string; direccion: string | null; lat: number; lng: number; reporteIds: string[]; mensaje: string }
interface Cuadra { calle: string | null; puntos: [number, number][] }

// Una zona cortada en el mapa. Primero el círculo; si el backend da la CUADRA
// de la calle, se dibuja una línea gruesa sobre la calle. Si no, queda el círculo.
function ZonaCortadaEnMapa({ zona }: { zona: ZonaCortadaPublica }) {
  const [cuadra, setCuadra] = useState<Cuadra | null>(null);
  useEffect(() => {
    let activo = true;
    fetch(`/api/mapa/cuadra?lat=${zona.lat}&lng=${zona.lng}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then((encontrada: Cuadra) => { if (activo && Array.isArray(encontrada.puntos) && encontrada.puntos.length >= 2) setCuadra(encontrada); })
      .catch(() => { /* sin Cuadra queda el círculo */ });
    return () => { activo = false; };
  }, [zona.lat, zona.lng]);

  const ventanita = (<Popup><strong>Zona cortada</strong><br />{cuadra?.calle ?? zona.direccion?.trim() ?? "Sin dirección"}<br />{zona.descripcion}</Popup>);

  if (cuadra) { return <Polyline positions={cuadra.puntos} pathOptions={{ color: COLOR_ZONA_CORTADA, weight: 12, opacity: 0.85, lineCap: "butt" }}>{ventanita}</Polyline>; }
  return <Circle center={[zona.lat, zona.lng]} radius={90} pathOptions={{ color: COLOR_ZONA_CORTADA, fillColor: COLOR_ZONA_CORTADA, fillOpacity: 0.3, weight: 2 }}>{ventanita}</Circle>;
}

function EnfocarReporte({ punto }: { punto: [number, number] | null }) {
  const mapa = useMap();
  useEffect(() => { if (punto) mapa.flyTo(punto, Math.max(mapa.getZoom(), 16)); }, [punto, mapa]);
  return null;
}

export default function Mapa({ publico = false }: { publico?: boolean }) {
  const [reportes, setReportes] = useState<ReporteMapa[]>([]);
  const [zonas, setZonas] = useState<ZonaCortadaPublica[]>([]);
  const [sugerencias, setSugerencias] = useState<ZonaCortadaSugerida[]>([]);
  const [error, setError] = useState<string | null>(null);
  // GPS + georef + punto manual
  const [puntoManual, setPuntoManual] = useState<[number, number] | null>(null);
  const [direccionBusqueda, setDireccionBusqueda] = useState("");
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const parametros = useSearchParams();
  const idReporteElegido = parametros.get("reporte");

  useEffect(() => {
    let activo = true;
    setError(null);

    const pedirReportes = publico ? "/api/mapa/publico" : "/api/reportes";
    fetch(pedirReportes, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((lista: unknown) => { if (activo) setReportes(Array.isArray(lista) ? (lista as ReporteMapa[]) : []); })
      .catch(() => { if (activo) { setReportes([]); setError("No se pudieron cargar los reportes."); } });

    fetch("/api/zonas/vigentes", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((lista: unknown) => { if (activo) setZonas(Array.isArray(lista) ? (lista as ZonaCortadaPublica[]) : []); })
      .catch(() => { if (activo) setZonas([]); });

    // sugerencias de zona cortada (IA); en público si falla no bloquea
    fetch("/api/copiloto/sugerir-zona-cortada", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((lista: unknown) => { if (activo) setSugerencias(Array.isArray(lista) ? (lista as ZonaCortadaSugerida[]) : []); })
      .catch(() => { if (activo) setSugerencias([]); });

    return () => { activo = false; };
  }, [publico]);

  const puntos = reportes.filter((r) => r.lat != null && r.lng != null);
  const zonasConCoord = zonas.filter((z) => z.lat != null && z.lng != null);

  let reporteElegido: ReporteMapa | null = null;
  if (idReporteElegido) reporteElegido = puntos.find((r) => r.id === idReporteElegido) ?? null;

  let puntoAEnfocar: [number, number] | null = null;
  if (puntoManual) puntoAEnfocar = puntoManual;
  else if (reporteElegido && reporteElegido.lat != null && reporteElegido.lng != null) puntoAEnfocar = [reporteElegido.lat, reporteElegido.lng];

  function usarGps() { if (!navigator.geolocation) { setError("Tu navegador no permite usar la ubicación."); return; } navigator.geolocation.getCurrentPosition((posicion) => { setPuntoManual([posicion.coords.latitude, posicion.coords.longitude]); }, () => setError("No pude obtener tu ubicación.")); }

  async function buscarDireccion() { if (!direccionBusqueda.trim()) return; setBuscandoDireccion(true); try { const parametros = new URLSearchParams({ direccion: direccionBusqueda.trim(), provincia: "corrientes", departamento: "capital", max: "1" }); const respuesta = await fetch(`https://apis.datos.gob.ar/georef/api/direcciones?${parametros}`); if (!respuesta.ok) throw new Error(); const datos = await respuesta.json() as { direcciones?: { nomenclatura?: string; ubicacion?: { lat?: number | null; lon?: number | null } }[] }; const primera = datos.direcciones?.[0]; const lat = primera?.ubicacion?.lat; const lon = primera?.ubicacion?.lon; if (lat == null || lon == null) { setError("No encontré esa dirección."); return; } setPuntoManual([lat, lon]); setDireccionBusqueda(primera?.nomenclatura ?? direccionBusqueda); } catch { setError("No pude buscar la dirección."); } finally { setBuscandoDireccion(false); } }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="buscar-direccion" className="sr-only">Buscar dirección</label>
        <input id="buscar-direccion" value={direccionBusqueda} onChange={(e) => setDireccionBusqueda(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void buscarDireccion(); } }} placeholder="Buscar dirección en Corrientes" className="min-w-0 flex-1 rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm" />
        <button type="button" onClick={() => void buscarDireccion()} disabled={buscandoDireccion} className="rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-60">{buscandoDireccion ? "Buscando…" : "Buscar dirección"}</button>
        <button type="button" onClick={usarGps} className="rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm hover:bg-slate-100">Usar GPS</button>
      </div>
      <div className="relative h-[70vh] min-h-[420px] w-full overflow-hidden rounded-lg border border-[var(--color-menta)]">
        <MapContainer center={CENTRO_CORRIENTES} zoom={ZOOM_INICIAL} className="h-full w-full" scrollWheelZoom>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />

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
                radius={reporte.id === idReporteElegido ? 11 : 8}
                pathOptions={{ color: "#FFFFFF", weight: 2, fillColor: meta.color, fillOpacity: 1 }}
              >
                <Popup>
                  <strong>{meta.texto}</strong>
                  {reporte.direccion && <><br />{reporte.direccion}</>}
                  {reporte.descripcion && <><br />{reporte.descripcion}</>}
                  {!publico && reporte.id && <><br /><a href={`/reportes/${reporte.id}`}>Ver reporte</a></>}
                </Popup>
              </CircleMarker>
            );
          })}

          {sugerencias.filter((s) => s.lat != null && s.lng != null).map((sugerencia, indice) => (
            <Circle
              key={`sugerencia-${(sugerencia.reporteIds ?? []).join("-") || indice}-${indice}`}
              center={[sugerencia.lat, sugerencia.lng]}
              radius={90}
              pathOptions={{ color: COLOR_SUGERENCIA_ZONA, fillColor: COLOR_SUGERENCIA_ZONA, fillOpacity: 0.06, weight: 1, dashArray: "4 4" }}
            >
              <Popup>
                <strong>Zona sugerida por IA</strong><br />{sugerencia.mensaje}<br />{sugerencia.descripcion}
                {sugerencia.direccion && <><br />{sugerencia.direccion}</>}
              </Popup>
            </Circle>
          ))}

          {puntoManual && <CircleMarker center={puntoManual} radius={10} pathOptions={{ color: "#FFFFFF", weight: 2, fillColor: "#1A73E8", fillOpacity: 1 }}><Popup>Punto elegido</Popup></CircleMarker>}

          <EnfocarReporte punto={puntoAEnfocar} />
          <AjustarMapa activo={!publico} />
        </MapContainer>

        {/* Leyenda */}
        <div className="absolute bottom-3 right-3 z-[1000] space-y-1 rounded-md bg-white/90 p-3 text-xs shadow">
          <p className="font-semibold">Nivel</p>
          {NIVELES.map((n) => {
            const color = COLOR_POR_NIVEL[n];
            return <div key={n} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />{n}</div>;
          })}
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-slate-400" aria-hidden="true" />Sin clasificar</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLOR_ZONA_CORTADA }} aria-hidden="true" />Zona cortada</div>
        </div>
      </div>
      {!publico && puntos.length === 0 && !error && <p className="text-sm text-slate-500">No hay reportes con ubicación todavía.</p>}
    </div>
  );
}
