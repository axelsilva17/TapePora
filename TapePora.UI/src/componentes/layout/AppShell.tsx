import { Outlet } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { useNavegacionVisible } from "../../hooks/useNavegacionVisible";
import { CopilotoOperativo } from "../copiloto/CopilotoOperativo";
import { BarraLateral } from "./BarraLateral";
import { Cabecera } from "./Cabecera";
import { PieDePagina } from "./PieDePagina";
import estilos from "./AppShell.module.css";

export function AppShell() {
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();
  const { usuario } = useAutenticacion();
  const esCoe = usuario?.rol === "OperadorCoe" || usuario?.rol === "Administrador";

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
        <PieDePagina />
      </div>
      {esCoe ? <CopilotoOperativo /> : null}
    </div>
  );
}
