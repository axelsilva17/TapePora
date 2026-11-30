import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from "react-leaflet";

import estilos from "./MapaZonaReporte.module.css";

type PropsMapaZonaReporte = {
  lat: number | null;
  lng: number | null;
  etiqueta?: string;
};

// Violeta neutro, el mismo que usa el mapa principal para puntos que no son semáforo.
const COLOR_ZONA = "#7B1FA2";

export function MapaZonaReporte({
  lat,
  lng,
  etiqueta = "Zona del reporte",
}: PropsMapaZonaReporte) {
  if (lat === null || lng === null) {
    return (
      <p className={estilos.vacio} role="status">
        Ubicación no disponible para este reporte.
      </p>
    );
  }

  const centro: [number, number] = [lat, lng];

  return (
    <div className={estilos.contenedor}>
      <MapContainer
        center={centro}
        zoom={16}
        scrollWheelZoom={false}
        className={estilos.mapa}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Circle
          center={centro}
          radius={60}
          pathOptions={{
            color: COLOR_ZONA,
            weight: 1,
            fillColor: COLOR_ZONA,
            fillOpacity: 0.18,
          }}
        />
        <CircleMarker
          center={centro}
          radius={7}
          pathOptions={{
            color: "#FFFFFF",
            weight: 2,
            fillColor: COLOR_ZONA,
            fillOpacity: 1,
          }}
        >
          <Popup>{etiqueta}</Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}
