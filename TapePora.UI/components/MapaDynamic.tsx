"use client";

import dynamic from "next/dynamic";

const MapaCliente = dynamic(() => import("@/components/Mapa"), {
  ssr: false,
  loading: () => <div className="h-[70vh] w-full animate-pulse rounded-lg bg-slate-100" />,
});

/** Envoltorio cliente para montar Leaflet sin SSR (Next no permite ssr:false en Server Components). */
export function MapaDynamic({ publico }: { publico?: boolean }) {
  return <MapaCliente publico={publico} />;
}
