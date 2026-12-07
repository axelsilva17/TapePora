import { AlertTriangle, Check, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ClasificacionValor = "Se puede pasar" | "Precaución" | "No se puede pasar";
export type EstadoTareaValor = "Libre" | "En camino" | "Resuelto" | "Asignada" | "Sin asignar";

const variantesClasificacion: Record<ClasificacionValor, { clase: string; Icono: LucideIcon }> = {
  "Se puede pasar": { clase: "exito", Icono: Check },
  "Precaución": { clase: "alerta", Icono: AlertTriangle },
  "No se puede pasar": { clase: "peligro", Icono: X },
};

export function Clasificacion({ nivel }: { nivel: ClasificacionValor }) {
  const { clase, Icono } = variantesClasificacion[nivel];
  return <span className={`pildora ${clase}`}><Icono className="icono" size={12} aria-hidden="true" />{nivel}</span>;
}

export function EstadoTarea({ estado }: { estado: EstadoTareaValor }) {
  const clase = estado === "Sin asignar" ? "estadoSinAsignar" : estado === "Libre" ? "estadoLibre" : estado === "Asignada" ? "estadoAsignada" : estado === "En camino" ? "estadoEnCamino" : "estadoResuelto";
  return <span className={`pildora ${clase}`}><span className="punto" aria-hidden="true" />{estado}</span>;
}

export function ChipFiltro({ activo = false, onClick, children }: { activo?: boolean; onClick?: () => void; children: ReactNode }) {
  return <button type="button" className={activo ? "chip chipActivo" : "chip"} onClick={onClick} aria-pressed={activo}>{children}</button>;
}
