import { Link } from "react-router-dom";

import { PaginaSimple } from "../componentes/layout/PaginaSimple";
import estilos from "./NoEncontrada.module.css";

/** Página 404 fuera del shell: se muestra aunque no haya sesión iniciada. */
export function NoEncontrada() {
  return (
    <PaginaSimple>
      <div className={estilos.panel}>
        <h1 className={estilos.titulo}>Página no encontrada</h1>
        <p className={estilos.texto}>
          La dirección que buscás no existe o fue movida. Podés volver al inicio
          para seguir navegando.
        </p>
        <Link to="/" className={estilos.enlace}>
          Volver al inicio
        </Link>
      </div>
    </PaginaSimple>
  );
}
