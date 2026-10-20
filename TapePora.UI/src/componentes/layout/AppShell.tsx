import { Outlet, useLocation } from "react-router-dom";

import { obtenerContextoPorRuta } from "../../navegacion/secciones";
import { BarraDemostracion } from "./BarraDemostracion";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import estilos from "./AppShell.module.css";

export function AppShell() {
  const { pathname } = useLocation();

  return (
    <div className={estilos.contenedor}>
      <BarraLateral />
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
