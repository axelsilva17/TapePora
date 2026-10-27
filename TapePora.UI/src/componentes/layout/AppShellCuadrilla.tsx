import { Outlet, useLocation } from "react-router-dom";

import { useNavegacionVisible } from "../../hooks/useNavegacionVisible";
import { BarraContexto } from "./BarraContexto";
import { BarraLateralCuadrilla } from "./BarraLateralCuadrilla";
import { CabeceraCuadrilla } from "./CabeceraCuadrilla";
import estilos from "./AppShellCuadrilla.module.css";

type Props = {
  /** Reemplaza el texto de contexto derivado de la ruta. */
  contexto?: string;
};

/** Texto de la barra de contexto para cada pantalla de la cuadrilla. */
function obtenerContextoPorRuta(pathname: string): string {
  if (pathname.endsWith("/resuelta")) {
    return "Estado real · 08 oct 2026 · Etapa 15:10 · resuelta";
  }

  if (pathname.startsWith("/cuadrilla/tareas/")) {
    return "Estado real · 08 oct 2026 · Etapa 14:42 · en camino";
  }

  if (pathname === "/cuadrilla/mi-perfil") {
    return "Estado real";
  }

  return "Estado real · 08 oct 2026 · Etapa 14:38 · asignada";
}

export function AppShellCuadrilla({ contexto }: Props) {
  const { pathname } = useLocation();
  const texto = contexto ?? obtenerContextoPorRuta(pathname);
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();

  return (
    <div className={estilos.contenedor}>
      <BarraLateralCuadrilla visible={navegacionVisible} />
      <div className={estilos.areaPrincipal}>
        <CabeceraCuadrilla
          navegacionVisible={navegacionVisible}
          alAlternarNavegacion={() =>
            setNavegacionVisible((visible) => !visible)
          }
        />
        <BarraContexto texto={texto} />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
