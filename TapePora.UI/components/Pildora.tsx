import type { ReactNode } from "react";

export type ClasificacionValor = "Se puede pasar" | "Precaución" | "No se puede pasar";
export type EstadoTareaValor = "Libre" | "En camino" | "Resuelto" | "Asignada" | "Sin asignar";

// Etiqueta mínima: punto de color + texto. Sin fondo ni borde de pastilla.
const variantesClasificacion: Record<ClasificacionValor, string> = {
  "Se puede pasar": "exito",
  "Precaución": "alerta",
  "No se puede pasar": "peligro",
};

export function claseClasificacion(texto?: string | null): string {
  const t = (texto ?? "").trim().toLowerCase();
  if (t.startsWith("se puede pasar")) return "exito";
  if (t.startsWith("precaucion") || t.startsWith("precauci")) return "alerta";
  if (t.includes("no se puede")) return "peligro";
  return "";
}

export function claseEstado(texto?: string | null): string {
  switch ((texto ?? "").trim().toLowerCase()) {
    case "sin asignar": return "estadoSinAsignar";
    case "libre":
    case "sin iniciar": return "estadoLibre";
    case "asignada": return "estadoAsignada";
    case "en camino": return "estadoEnCamino";
    case "resuelto":
    case "resuelta": return "estadoResuelto";
    case "visitada": return "exito";
    default: return "";
  }
}

export function Clasificacion({ nivel }: { nivel: ClasificacionValor }) {
  return <span className={`pildora ${variantesClasificacion[nivel]}`}>{nivel}</span>;
}

export function EstadoTarea({ estado }: { estado: EstadoTareaValor }) {
  const clase = estado === "Sin asignar" ? "estadoSinAsignar" : estado === "Libre" ? "estadoLibre" : estado === "Asignada" ? "estadoAsignada" : estado === "En camino" ? "estadoEnCamino" : "estadoResuelto";
  return <span className={`pildora ${clase}`}>{estado}</span>;
}

export function ChipFiltro({ activo = false, onClick, children }: { activo?: boolean; onClick?: () => void; children: ReactNode }) {
  return <button type="button" className={activo ? "chip chipActivo" : "chip"} onClick={onClick} aria-pressed={activo}>{children}</button>;
}
