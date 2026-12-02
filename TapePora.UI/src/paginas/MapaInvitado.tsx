import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Boton } from "../componentes/ui";
// traigo el mapa de verdad (el mismo que ve el COE) para mostrárselo también al invitado
import { Mapa } from "./Mapa";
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
        {/* El mismo mapa del COE, en modo público: zonas cortadas y semáforo,
            sin la ficha del reporte */}
        <Mapa publico />
      </div>
    </div>
  );
}
