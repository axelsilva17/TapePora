import { ArrowUpRight, ChevronsLeft, Menu, User, Waves } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { secciones } from "../../navegacion/secciones";
import estilos from "./BarraLateral.module.css";

type Props = {
  /** Estado de la navegación: expandida o contraída en riel. */
  visible: boolean;
  /** Alterna entre expandida y contraída. */
  alAlternarNavegacion: () => void;
};

export function BarraLateral({ visible, alAlternarNavegacion }: Props) {
  const { usuario, cerrarSesion } = useAutenticacion();
  const navegar = useNavigate();

  /** Las secciones con roles restringidos solo se muestran a esos roles. */
  const seccionesVisibles = secciones.filter(
    (seccion) =>
      !seccion.roles ||
      (usuario != null && seccion.roles.includes(usuario.rol)),
  );

  const salir = () => {
    cerrarSesion();
    navegar("/login");
  };

  const clases = [estilos.barra, visible ? null : estilos.oculta]
    .filter(Boolean)
    .join(" ");

  const etiquetaNavegacion = visible
    ? "Ocultar navegación"
    : "Mostrar navegación";

  return (
    <aside id="navegacion-principal" className={clases}>
      <div className={estilos.encabezado}>
        <div className={estilos.identidad}>
          <span className={estilos.simbolo} aria-hidden="true">
            <Waves size={24} strokeWidth={2} />
          </span>
          <span className={estilos.marca}>TapePorãApp</span>
        </div>

        <button
          type="button"
          className={estilos.botonNavegacion}
          onClick={alAlternarNavegacion}
          aria-expanded={visible}
          aria-controls="navegacion-principal"
          aria-label={etiquetaNavegacion}
          title={etiquetaNavegacion}
        >
          {visible ? (
            <ChevronsLeft size={18} aria-hidden="true" />
          ) : (
            <Menu size={18} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className={estilos.perfil}>
        <p className={estilos.perfilRol}>CENTRO DE OPERACIONES</p>
        <p className={estilos.perfilDetalle}>
          {usuario?.detalle ?? "Sin datos de sesión"}
        </p>
      </div>

      <nav className={estilos.menu} aria-label="Secciones del centro de operaciones">
        {seccionesVisibles.map(({ etiqueta, ruta, icono: Icono }) => (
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

        <NavLink
          to="/mi-perfil"
          className={({ isActive }) =>
            isActive ? `${estilos.item} ${estilos.itemActivo}` : estilos.item
          }
        >
          <User className={estilos.icono} size={18} aria-hidden="true" />
          <span className={estilos.etiqueta}>Mi perfil</span>
        </NavLink>
      </nav>

      <div className={estilos.sesion}>
        <p className={estilos.sesionNombre}>
          {usuario?.nombre ?? "Sin sesión iniciada"}
        </p>
        <p className={estilos.sesionDetalle}>
          {usuario?.detalle ?? "Sin datos de sesión"}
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
