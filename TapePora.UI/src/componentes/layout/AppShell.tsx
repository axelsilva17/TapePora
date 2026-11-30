import { Outlet } from "react-router-dom";

import { useNavegacionVisible } from "../../hooks/useNavegacionVisible";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import estilos from "./AppShell.module.css";

export function AppShell() {
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();

  return (
    <div className={estilos.contenedor}>
      <BarraLateral
        visible={navegacionVisible}
        alAlternarNavegacion={() =>
          setNavegacionVisible((visible) => !visible)
        }
      />
      <div className={estilos.areaPrincipal}>
        <Cabecera />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
