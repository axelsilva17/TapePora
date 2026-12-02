import { ArrowUpRight, ChevronsLeft, Menu, User } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { secciones } from "../../navegacion/secciones";
import logo from "../../recursos/imagenes/tapepora-logo.svg";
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

  const esVecino = usuario?.rol === "Persona";
  const etiquetaContexto = esVecino ? "VECINO" : "CENTRO DE OPERACIONES";
  const ariaMenu = esVecino
    ? "Secciones del vecino"
    : "Secciones del centro de operaciones";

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
          <img
            className={estilos.simbolo}
            src={logo}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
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
        <p className={estilos.perfilRol}>{etiquetaContexto}</p>
      </div>

      <nav className={estilos.menu} aria-label={ariaMenu}>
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
        <button
          type="button"
          className={estilos.cerrarSesion}
          onClick={salir}
        >
          Cerrar sesión
          <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
