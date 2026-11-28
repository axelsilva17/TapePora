import { ArrowUpRight, ChevronsLeft, Menu, Waves } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import estilos from "./BarraLateralCuadrilla.module.css";

const enlaces = [
  { etiqueta: "Mis tareas", ruta: "/cuadrilla/mis-tareas" },
  { etiqueta: "Mi perfil", ruta: "/cuadrilla/mi-perfil" },
];

function esEnlaceActivo(ruta: string, pathname: string): boolean {
  if (ruta === "/cuadrilla/mis-tareas") {
    return (
      pathname === ruta ||
      pathname === "/cuadrilla" ||
      pathname.startsWith("/cuadrilla/tareas")
    );
  }

  return pathname === ruta;
}

type Props = {
  /** Estado de la navegación: expandida o contraída en riel. */
  visible: boolean;
  /** Alterna entre expandida y contraída. */
  alAlternarNavegacion: () => void;
};

export function BarraLateralCuadrilla({
  visible,
  alAlternarNavegacion,
}: Props) {
  const { pathname } = useLocation();
  const { usuario, cerrarSesion } = useAutenticacion();
  const navegar = useNavigate();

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
    <aside id="navegacion-cuadrilla" className={clases}>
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
          aria-controls="navegacion-cuadrilla"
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
        <p className={estilos.perfilRol}>CUADRILLA</p>
        <p className={estilos.perfilDetalle}>
          {usuario?.detalle ?? "Sin datos de cuadrilla"}
        </p>
      </div>

      <nav className={estilos.menu} aria-label="Secciones de la cuadrilla">
        {enlaces.map(({ etiqueta, ruta }) => {
          const activo = esEnlaceActivo(ruta, pathname);

          return (
            <NavLink
              key={ruta}
              to={ruta}
              className={
                activo ? `${estilos.item} ${estilos.itemActivo}` : estilos.item
              }
              aria-current={activo ? "page" : undefined}
            >
              {etiqueta}
            </NavLink>
          );
        })}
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
