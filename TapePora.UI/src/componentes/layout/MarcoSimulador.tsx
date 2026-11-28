import { Outlet } from "react-router-dom";

import { AppShell } from "./AppShell";

/**
 * Layout de las pantallas de carga: el simulador de tormenta,
 * disponible solo para la administración, y el formulario de nuevo reporte.
 */
export function MarcoSimulador() {
  return <AppShell />;
}
