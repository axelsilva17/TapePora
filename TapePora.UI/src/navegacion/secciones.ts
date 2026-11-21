import {
  Ban,
  ClipboardList,
  CloudRain,
  LayoutDashboard,
  MapPin,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Rol } from "../tipos/usuario";

export type Seccion = {
  /** Texto visible en el menú, en la miga y en el título de página. */
  etiqueta: string;
  /** Ruta destino del item. */
  ruta: string;
  /** Ícono Lucide del item. */
  icono: LucideIcon;
  /** Bajada de una línea bajo el título de página. */
  descripcion: string;
  /** Texto de la barra de contexto de demostración para esta sección. */
  contextoDemostracion: string;
  /** Roles autorizados a ver el item; si se omite, está disponible para todos. */
  roles?: Rol[];
};

export const secciones: Seccion[] = [
  {
    etiqueta: "Centro de operaciones",
    ruta: "/",
    icono: LayoutDashboard,
    descripcion:
      "Central de coordinación de la respuesta ante temporales. Ve todo en un mapa y decide qué hacer.",
    contextoDemostracion:
      "Estado real · Etapa 14:37 · 3 cortes vigentes · 08 oct 2026",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Reportes",
    ruta: "/reportes",
    icono: MapPin,
    descripcion:
      "Reportes de calles con foto, clasificados por IA. El operador puede corregir la clasificación.",
    contextoDemostracion: "Estado real",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Zonas cortadas",
    ruta: "/zonas-cortadas",
    icono: Ban,
    descripcion:
      "Cortes definidos manualmente por el COE. Un corte permanece vigente hasta que el COE lo actualice o lo levante.",
    contextoDemostracion: "Estado real",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Tareas y cuadrillas",
    ruta: "/tareas",
    icono: ClipboardList,
    descripcion:
      "El operador convierte un reporte en una tarea y se la asigna a una cuadrilla, que marca su avance.",
    contextoDemostracion:
      "Estado real · Etapa 14:42 · T-012 pasa a En camino · 08 oct 2026",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Gestión de Usuarios",
    ruta: "/usuarios",
    icono: Users,
    descripcion:
      "Administración de operadores internos, roles y control de acceso al sistema del COE.",
    contextoDemostracion: "Estado real",
    roles: ["Administrador"],
  },
  {
    etiqueta: "Simulador de tormenta",
    ruta: "/simulador",
    icono: CloudRain,
    descripcion:
      "Carga reportes de prueba para mostrar el sistema funcionando aunque no esté lloviendo.",
    contextoDemostracion: "Simulación · datos de prueba",
    roles: ["Administrador"],
  },
  {
    etiqueta: "Nuevo reporte",
    ruta: "/nuevo-reporte",
    icono: MapPin,
    descripcion: "Carga de prueba de un reporte enviado por un vecino.",
    contextoDemostracion: "Simulación · datos de prueba",
    roles: ["Persona", "OperadorCoe", "Administrador"],
  },
];

export const seccionPorDefecto: Seccion = secciones[0];

/** Resuelve la sección activa a partir del pathname actual. */
export function obtenerSeccionPorRuta(pathname: string): Seccion {
  const encontrada = secciones.find((seccion) =>
    seccion.ruta === "/"
      ? pathname === "/"
      : pathname === seccion.ruta || pathname.startsWith(`${seccion.ruta}/`),
  );

  return encontrada ?? seccionPorDefecto;
}

/** Texto de la barra de contexto según la ruta, incluidas las subpáginas. */
export function obtenerContextoPorRuta(pathname: string): string {
  if (
    pathname === "/tareas/nueva" ||
    pathname.startsWith("/tareas/nueva/")
  ) {
    return "Estado real · Etapa 14:38 · asignación confirmada · 08 oct 2026";
  }

  if (pathname.startsWith("/reportes/") && pathname.endsWith("/revisar")) {
    return "Estado real · Etapa 14:35 · propuesta sin guardar · 08 oct 2026";
  }

  return obtenerSeccionPorRuta(pathname).contextoDemostracion;
}
