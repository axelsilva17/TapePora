import { useLocation } from "react-router-dom";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { obtenerSeccionPorRuta } from "../navegacion/secciones";
import estilos from "./EnConstruccion.module.css";

export function EnConstruccion() {
  const { pathname } = useLocation();
  const seccion = obtenerSeccionPorRuta(pathname);

  return (
    <>
      <EncabezadoPagina
        titulo={seccion.etiqueta}
        descripcion={seccion.descripcion}
      />
      <div className={estilos.panel}>
        <p className={estilos.mensaje}>
          Esta pantalla todavía no está disponible. El módulo se habilita en una
          próxima etapa.
        </p>
      </div>
    </>
  );
}
