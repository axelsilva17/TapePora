import { AlertTriangle, Check, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import estilos from "./Pildora.module.css";

/* ---------- Estado de tarea ---------- */

export type EstadoTareaValor =
  | "Libre"
  | "En camino"
  | "Resuelto"
  | "Asignada"
  | "Sin asignar";

type PropsEstadoTarea = {
  estado: EstadoTareaValor;
};

const variantesEstado = {
  "Sin asignar": estilos.estadoSinAsignar,
  Libre: estilos.estadoLibre,
  Asignada: estilos.estadoAsignada,
  "En camino": estilos.estadoEnCamino,
  Resuelto: estilos.estadoResuelto,
} satisfies Record<EstadoTareaValor, string>;

export function EstadoTarea({ estado }: PropsEstadoTarea) {
  return (
    <span className={`${estilos.pildora} ${variantesEstado[estado]}`}>
      <span className={estilos.punto} aria-hidden="true" />
      {estado}
    </span>
  );
}

/* ---------- Clasificación de calle ---------- */

export type ClasificacionValor =
  | "Se puede pasar"
  | "Precaución"
  | "No se puede pasar";

type PropsClasificacion = {
  nivel: ClasificacionValor;
};

const variantesClasificacion = {
  "Se puede pasar": { clase: estilos.exito, Icono: Check },
  Precaución: { clase: estilos.alerta, Icono: AlertTriangle },
  "No se puede pasar": { clase: estilos.peligro, Icono: X },
} satisfies Record<ClasificacionValor, { clase: string; Icono: LucideIcon }>;

export function Clasificacion({ nivel }: PropsClasificacion) {
  const { clase, Icono } = variantesClasificacion[nivel];

  return (
    <span className={`${estilos.pildora} ${clase}`}>
      <Icono className={estilos.icono} size={12} aria-hidden="true" />
      {nivel}
    </span>
  );
}

/* ---------- Chips de filtro ---------- */

type PropsChipFiltro = {
  activo?: boolean;
  onClick?: () => void;
  children: ReactNode;
};

export function ChipFiltro({
  activo = false,
  onClick,
  children,
}: PropsChipFiltro) {
  return (
    <button
      type="button"
      className={activo ? `${estilos.chip} ${estilos.chipActivo}` : estilos.chip}
      onClick={onClick}
      aria-pressed={activo}
    >
      {children}
    </button>
  );
}

/* ---------- Chip de corte ---------- */

type PropsChipCorte = {
  children: ReactNode;
};

export function ChipCorte({ children }: PropsChipCorte) {
  return (
    <span className={estilos.corte}>
      <X className={estilos.iconoCorte} size={10} aria-hidden="true" />
      {children}
    </span>
  );
}
