"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

import { AjustarMapa } from "@/components/AjustarMapa";

import "leaflet/dist/leaflet.css";

export type Punto = [number, number];

// Centro de Corrientes: es donde arranca el mapa si todavía no hay punto elegido
const CENTRO_CORRIENTES: Punto = [-27.4692, -58.8306];

function ElegirPunto({ alElegir }: { alElegir: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(evento) {
      alElegir(evento.latlng.lat, evento.latlng.lng);
    },
  });
  return null;
}

function CentrarEnPunto({ punto }: { punto: Punto | null }) {
  const mapa = useMap();

  useEffect(() => {
    if (punto === null) return;
    mapa.flyTo(punto, Math.max(mapa.getZoom(), 16));
  }, [punto, mapa]);

  return null;
}

export default function MapaPunto({ punto, alElegir }: { punto: Punto | null; alElegir: (lat: number, lng: number) => void }) {
  return (
    <MapContainer center={punto ?? CENTRO_CORRIENTES} zoom={14} scrollWheelZoom className="h-64 w-full rounded-md">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ElegirPunto alElegir={alElegir} />
      <AjustarMapa activo={true} />
      <CentrarEnPunto punto={punto} />
      {punto && (
        <CircleMarker
          center={punto}
          radius={9}
          pathOptions={{ color: "#FFFFFF", weight: 2, fillColor: "#1A73E8", fillOpacity: 1 }}
        />
      )}
    </MapContainer>
  );
}
