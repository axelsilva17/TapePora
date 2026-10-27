import { ArrowUpRight, Waves } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { secciones } from "../../navegacion/secciones";
import estilos from "./BarraLateral.module.css";

type Props = {
  /** Oculta la barra sin desmontarla, para no perder su estado. */
  visible: boolean;
};

export function BarraLateral({ visible }: Props) {
  const { usuario, cerrarSesion } = useAutenticacion();
  const navegar = useNavigate();

  const salir = () => {
    cerrarSesion();
    navegar("/login");
  };

  const clases = [estilos.barra, visible ? null : estilos.oculta]
    .filter(Boolean)
    .join(" ");

  return (
    <aside id="navegacion-principal" className={clases}>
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
        <p className={estilos.sesionNombre}>
          {usuario?.nombre ?? "Operador del COE"}
        </p>
        <p className={estilos.sesionDetalle}>
          {usuario?.detalle ?? "Sesión de demostración"}
        </p>
        <button
          type="button"
          className={estilos.cerrarSesion}
          onClick={salir}
        >
          Cerrar sesión
          <ArrowUpRight size={12} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
