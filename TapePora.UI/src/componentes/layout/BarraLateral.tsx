import { ArrowUpRight, Waves } from "lucide-react";
import { NavLink } from "react-router-dom";

import { secciones } from "../../navegacion/secciones";
import estilos from "./BarraLateral.module.css";

export function BarraLateral() {
  return (
    <aside className={estilos.barra}>
      <div className={estilos.identidad}>
        <span className={estilos.simbolo} aria-hidden="true">
          <Waves size={24} strokeWidth={2} />
        </span>
        <span className={estilos.marca}>TapePorãApp</span>
      </div>

      <div className={estilos.perfil}>
        <p className={estilos.perfilRol}>CENTRO DE OPERACIONES</p>
        <p className={estilos.perfilDetalle}>Corrientes · Perfil autorizado</p>
      </div>

      <nav className={estilos.menu} aria-label="Secciones del centro de operaciones">
        {secciones.map(({ etiqueta, ruta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end={ruta === "/"}
            className={({ isActive }) =>
              isActive ? `${estilos.item} ${estilos.itemActivo}` : estilos.item
            }
          >
            <Icono className={estilos.icono} size={18} aria-hidden="true" />
            <span className={estilos.etiqueta}>{etiqueta}</span>
          </NavLink>
        ))}
      </nav>

      <div className={estilos.sesion}>
        <p className={estilos.sesionNombre}>Lucía Fernández</p>
        <p className={estilos.sesionDetalle}>Operadora COE · Turno tarde</p>
        <button type="button" className={estilos.cerrarSesion}>
          Cerrar sesión
          <ArrowUpRight size={12} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
