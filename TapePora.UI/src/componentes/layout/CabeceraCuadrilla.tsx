import { Fragment } from "react";
import { useLocation } from "react-router-dom";

import estilos from "./CabeceraCuadrilla.module.css";

const migaBase = ["TapePorãApp", "Cuadrilla", "Cuadrilla 2"];

/** Último tramo de la miga según la ruta activa. */
function obtenerUltimaMiga(pathname: string): string {
  if (pathname.endsWith("/resuelta")) {
    return "Tarea resuelta";
  }

  if (pathname.startsWith("/cuadrilla/tareas/")) {
    return "Detalle de tarea";
  }

  if (pathname === "/cuadrilla/mi-perfil") {
    return "Mi perfil";
  }

  return "Mis tareas";
}

export function CabeceraCuadrilla() {
  const { pathname } = useLocation();
  const miga = [...migaBase, obtenerUltimaMiga(pathname)];

  return (
    <header className={estilos.cabecera}>
      <nav className={estilos.miga} aria-label="Ubicación actual">
        <ol className={estilos.migaLista}>
          {miga.map((parte, indice) => (
            <Fragment key={`${parte}-${indice}`}>
              {indice > 0 ? (
                <li className={estilos.separador} aria-hidden="true">
                  /
                </li>
              ) : null}
              <li aria-current={indice === miga.length - 1 ? "page" : undefined}>
                {parte}
              </li>
            </Fragment>
          ))}
        </ol>
      </nav>

      <div className={estilos.pill}>Entorno de demostración</div>
    </header>
  );
}
