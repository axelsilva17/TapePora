import type { Rol } from "../tipos/usuario";

/**
 * Ruta de inicio de cada rol dentro de la demostración.
 * El vecino entra al formulario de nuevo reporte, el COE y la administración
 * al centro de operaciones, y la cuadrilla a su lista de tareas.
 */
export const rutaInicioPorRol: Record<Rol, string> = {
  Persona: "/nuevo-reporte",
  OperadorCoe: "/",
  Cuadrilla: "/cuadrilla/mis-tareas",
  Administrador: "/",
};
