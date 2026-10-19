import { useLocation } from "react-router-dom";

import { obtenerSeccionPorRuta } from "../../navegacion/secciones";
import estilos from "./Cabecera.module.css";

export function Cabecera() {
  const { pathname } = useLocation();
  const seccionActual = obtenerSeccionPorRuta(pathname);

  return (
    <header className={estilos.cabecera}>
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

      <div className={estilos.pillEstado}>
        <span className={estilos.punto} aria-hidden="true">
          •
        </span>
        <span className={estilos.pillTexto}>Entorno de demostración</span>
      </div>
    </header>
  );
}
