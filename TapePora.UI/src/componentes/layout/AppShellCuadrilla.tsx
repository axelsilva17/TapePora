import { Outlet } from "react-router-dom";

import { useNavegacionVisible } from "../../hooks/useNavegacionVisible";
import { BarraLateralCuadrilla } from "./BarraLateralCuadrilla";
import { CabeceraCuadrilla } from "./CabeceraCuadrilla";
import estilos from "./AppShellCuadrilla.module.css";

export function AppShellCuadrilla() {
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();

  return (
    <div className={estilos.contenedor}>
      <BarraLateralCuadrilla
        visible={navegacionVisible}
        alAlternarNavegacion={() =>
          setNavegacionVisible((visible) => !visible)
        }
      />
      <div className={estilos.areaPrincipal}>
        <CabeceraCuadrilla />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
