import { Outlet, useLocation } from "react-router-dom";

import { obtenerSeccionPorRuta } from "../../navegacion/secciones";
import { BarraDemostracion } from "./BarraDemostracion";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import { EncabezadoPagina } from "./EncabezadoPagina";
import estilos from "./AppShell.module.css";

export function AppShell() {
  const { pathname } = useLocation();
  const seccion = obtenerSeccionPorRuta(pathname);

  return (
    <div className={estilos.contenedor}>
      <BarraLateral />
      <div className={estilos.areaPrincipal}>
        <Cabecera />
        <BarraDemostracion texto={seccion.contextoDemostracion} />
        <main className={estilos.contenido}>
          <EncabezadoPagina
            titulo={seccion.etiqueta}
            descripcion={seccion.descripcion}
          />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
