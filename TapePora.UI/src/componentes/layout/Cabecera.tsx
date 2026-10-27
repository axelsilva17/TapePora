import { ChevronsLeft, Menu } from "lucide-react";
import { useLocation } from "react-router-dom";

import { obtenerSeccionPorRuta } from "../../navegacion/secciones";
import estilos from "./Cabecera.module.css";

type Props = {
  navegacionVisible: boolean;
  alAlternarNavegacion: () => void;
};

export function Cabecera({ navegacionVisible, alAlternarNavegacion }: Props) {
  const { pathname } = useLocation();
  const seccionActual = obtenerSeccionPorRuta(pathname);
  const etiquetaNavegacion = navegacionVisible
    ? "Ocultar navegación"
    : "Mostrar navegación";

  return (
    <header className={estilos.cabecera}>
      <div className={estilos.izquierda}>
        <button
          type="button"
          className={estilos.botonNavegacion}
          onClick={alAlternarNavegacion}
          aria-expanded={navegacionVisible}
          aria-controls="navegacion-principal"
          aria-label={etiquetaNavegacion}
          title={etiquetaNavegacion}
        >
          {navegacionVisible ? (
            <ChevronsLeft size={18} aria-hidden="true" />
          ) : (
            <Menu size={18} aria-hidden="true" />
          )}
        </button>

        <nav className={estilos.miga} aria-label="Ubicación actual">
          <ol className={estilos.migaLista}>
            <li>TapePorãApp</li>
            <li className={estilos.separador} aria-hidden="true">
              /
            </li>
            <li>COE</li>
            <li className={estilos.separador} aria-hidden="true">
              /
            </li>
            <li aria-current="page">{seccionActual.etiqueta}</li>
          </ol>
        </nav>
      </div>

      <div className={estilos.pillEstado}>
        <span className={estilos.punto} aria-hidden="true">
          •
        </span>
        <span className={estilos.pillTexto}>Estado real</span>
      </div>
    </header>
  );
}
