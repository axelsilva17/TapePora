import {
  Ban,
  ClipboardList,
  CloudRain,
  LayoutDashboard,
  MapPin,
  User,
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
  /** Texto de contexto honesto para esta sección. */
  contexto: string;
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
    contexto: "Datos del servidor",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Reportes",
    ruta: "/reportes",
    icono: MapPin,
    descripcion:
      "Reportes guardados en el servidor, con foto y clasificación por IA.",
    contexto: "Datos del servidor",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Zonas cortadas",
    ruta: "/zonas-cortadas",
    icono: Ban,
    descripcion: "Módulo todavía no disponible.",
    contexto: "Sin datos disponibles",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Tareas y cuadrillas",
    ruta: "/tareas",
    icono: ClipboardList,
    descripcion:
      "Vista previa de una tarea a partir de un reporte guardado. La asignación todavía no se guarda en el servidor.",
    contexto: "Sin tareas guardadas",
    roles: ["OperadorCoe", "Administrador"],
  },
  {
    etiqueta: "Gestión de Usuarios",
    ruta: "/usuarios",
    icono: Users,
    descripcion:
      "Usuarios guardados en el servidor. Solo los administradores pueden consultarlos.",
    contexto: "Datos del servidor",
    roles: ["Administrador"],
  },
  {
    etiqueta: "Simulador de tormenta",
    ruta: "/simulador",
    icono: CloudRain,
    descripcion:
      "Espacio reservado para simulaciones. No genera reportes ni guarda datos.",
    contexto: "Sin datos disponibles",
    roles: ["Administrador"],
  },
  {
    etiqueta: "Nuevo reporte",
    ruta: "/nuevo-reporte",
    icono: MapPin,
    descripcion: "Carga de un reporte enviado por un vecino.",
    contexto: "Sin datos cargados",
    roles: ["Persona"],
  },
];

export const seccionPorDefecto: Seccion = secciones[0];

/**
 * Perfil: el menú ya lo dibuja por separado en cada shell, así que no se agrega
 * a `secciones`, pero la miga y la barra de contexto sí lo necesitan.
 */
const seccionPerfil: Seccion = {
  etiqueta: "Mi perfil",
  ruta: "/mi-perfil",
  icono: User,
  descripcion: "Datos de tu sesión y accesos según tu rol.",
  contexto: "Datos de la sesión",
};

/** Resuelve la sección activa a partir del pathname actual. */
export function obtenerSeccionPorRuta(pathname: string): Seccion {
  if (pathname === "/mi-perfil" || pathname === "/cuadrilla/mi-perfil") {
    return seccionPerfil;
  }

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
    return "Vista previa sin guardar";
  }

  if (pathname.startsWith("/reportes/") && pathname.endsWith("/revisar")) {
    return "Datos del servidor";
  }

  return obtenerSeccionPorRuta(pathname).contexto;
}

/** Texto de contexto honesto para las pantallas de la cuadrilla. */
export function obtenerContextoCuadrillaPorRuta(pathname: string): string {
  if (pathname.endsWith("/resuelta")) {
    return "Sin tareas resueltas guardadas";
  }

  if (pathname.startsWith("/cuadrilla/tareas/")) {
    return "Sin tareas guardadas";
  }

  if (pathname === "/cuadrilla/mi-perfil") {
    return "Datos de la sesión";
  }

  return "Sin tareas guardadas";
}
