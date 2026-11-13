import { Outlet } from "react-router-dom";

import { AppShell } from "./AppShell";

/**
 * El simulador es la pantalla de inicio del vecino y una sección del COE.
 * El COE lo ve dentro del shell con su menú; el vecino, dentro del mismo shell
 * con su menú de navegación (Reportes para realizar reportes, Mi perfil, ...).
 */
export function MarcoSimulador() {
  return <AppShell />;
}
