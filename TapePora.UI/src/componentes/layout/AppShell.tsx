import { Outlet, useLocation } from "react-router-dom";

import { useNavegacionVisible } from "../../hooks/useNavegacionVisible";
import { obtenerContextoPorRuta } from "../../navegacion/secciones";
import { BarraDemostracion } from "./BarraDemostracion";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import estilos from "./AppShell.module.css";

export function AppShell() {
  const { pathname } = useLocation();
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
        <BarraDemostracion texto={obtenerContextoPorRuta(pathname)} />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
