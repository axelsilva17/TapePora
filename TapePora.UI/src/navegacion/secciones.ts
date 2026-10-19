import {
  Ban,
  ClipboardList,
  CloudRain,
  LayoutDashboard,
  MapPin,
  type LucideIcon,
} from "lucide-react";

export type Seccion = {
  /** Texto visible en el menú y en la miga de la cabecera. */
  etiqueta: string;
  /** Ruta destino del item. */
  ruta: string;
  /** Ícono Lucide del item. */
  icono: LucideIcon;
};

export const secciones: Seccion[] = [
  {
    etiqueta: "Centro de operaciones",
    ruta: "/",
    icono: LayoutDashboard,
  },
  {
    etiqueta: "Reportes",
    ruta: "/reportes",
    icono: MapPin,
  },
  {
    etiqueta: "Zonas cortadas",
    ruta: "/zonas-cortadas",
    icono: Ban,
  },
  {
    etiqueta: "Tareas y cuadrillas",
    ruta: "/tareas",
    icono: ClipboardList,
  },
  {
    etiqueta: "Simulador de tormenta",
    ruta: "/simulador",
    icono: CloudRain,
  },
];

export const seccionPorDefecto: Seccion = secciones[0];

/** Resuelve la sección activa a partir del pathname actual. */
export function obtenerSeccionPorRuta(pathname: string): Seccion {
  const encontrada = secciones.find((seccion) => seccion.ruta === pathname);
  return encontrada ?? seccionPorDefecto;
}
