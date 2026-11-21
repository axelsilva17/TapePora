import { useLocation } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { obtenerSeccionPorRuta } from "../../navegacion/secciones";
import estilos from "./Cabecera.module.css";

export function Cabecera() {
  const { pathname } = useLocation();
  const { usuario } = useAutenticacion();
  const seccionActual = obtenerSeccionPorRuta(pathname);

  const etiquetaRol =
    usuario?.rol === "Persona"
      ? "Vecino"
      : usuario?.rol === "Administrador"
        ? "Administración"
        : "COE";

  const datosDePrueba =
    seccionActual.ruta === "/simulador" ||
    seccionActual.ruta === "/nuevo-reporte";

  return (
    <header className={estilos.cabecera}>
      <nav className={estilos.miga} aria-label="Ubicación actual">
        <ol className={estilos.migaLista}>
          <li>TapePorãApp</li>
          <li className={estilos.separador} aria-hidden="true">
            /
          </li>
          <li>{etiquetaRol}</li>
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
        <span className={estilos.pillTexto}>
          {datosDePrueba ? "Datos de prueba" : "Estado real"}
        </span>
      </div>
    </header>
  );
}
