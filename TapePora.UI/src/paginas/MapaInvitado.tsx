import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Boton } from "../componentes/ui";
import estilos from "./MapaInvitado.module.css";

export function MapaInvitado() {
  const navegar = useNavigate();

  return (
    <div className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <h1 className={estilos.titulo}>Mapa</h1>
        <Boton
          variante="secundario"
          onClick={() => navegar("/login")}
          icono={<ArrowLeft size={14} />}
        >
          Volver al login
        </Boton>
      </header>

      <div className={estilos.contenedorMapa}>
        <img
          src="/recursos/figma/mapa-gestion.png"
          alt="Mapa de gestión"
          className={estilos.imagenMapa}
        />
      </div>
    </div>
  );
}
