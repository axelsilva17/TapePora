import type { Rol } from "../tipos/usuario";

/**
 * Ruta de inicio de cada rol dentro de la demostración.
 * El vecino entra al simulador, el COE al centro de operaciones y
 * la cuadrilla a su lista de tareas.
 */
export const rutaInicioPorRol: Record<Rol, string> = {
  Persona: "/simulador",
  OperadorCoe: "/",
  Cuadrilla: "/cuadrilla/mis-tareas",
};
