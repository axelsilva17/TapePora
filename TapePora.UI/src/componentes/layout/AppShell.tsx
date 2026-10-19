import { Outlet } from "react-router-dom";

import { BarraDemostracion } from "./BarraDemostracion";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import estilos from "./AppShell.module.css";

type Props = {
  /** Sobrescribe el texto de la barra de contexto de demostración. */
  contextoDemostracion?: string;
};

export function AppShell({ contextoDemostracion }: Props) {
  return (
    <div className={estilos.contenedor}>
      <BarraLateral />
      <div className={estilos.areaPrincipal}>
        <Cabecera />
        <BarraDemostracion texto={contextoDemostracion} />
        <main className={estilos.contenido}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
