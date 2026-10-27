import { Outlet } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { AppShell } from "./AppShell";
import { PaginaSimple } from "./PaginaSimple";

/**
 * El simulador es la pantalla de inicio del vecino y una sección del COE.
 * El COE lo ve dentro del shell con su menú; el vecino, en el marco simple.
 */
export function MarcoSimulador() {
  const { usuario } = useAutenticacion();

  if (usuario?.rol === "OperadorCoe") {
    return <AppShell />;
  }

  return (
    <PaginaSimple>
      <Outlet />
    </PaginaSimple>
  );
}
