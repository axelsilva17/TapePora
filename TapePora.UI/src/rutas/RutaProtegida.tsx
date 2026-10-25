import { Navigate, Outlet } from "react-router-dom";

import { useAutenticacion } from "../contexto/ContextoAutenticacion";
import { rutaInicioPorRol } from "../navegacion/rutas";
import type { Rol } from "../tipos/usuario";

type Props = {
  roles?: Rol[];
};

/**
 * Guarda de rutas: exige sesión activa y, si se indica, un rol concreto.
 * Sin sesión deriva al ingreso; con un rol distinto, a su ruta de inicio.
 */
export function RutaProtegida({ roles }: Props) {
  const { usuario } = useAutenticacion();

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={rutaInicioPorRol[usuario.rol]} replace />;
  }

  return <Outlet />;
}
