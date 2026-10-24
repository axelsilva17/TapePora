import type { Rol, Usuario } from "../tipos/usuario";

/**
 * Catálogo de perfiles de la demostración.
 * No hay backend ni credenciales: cada perfil abre las pantallas de su rol.
 */

export const usuariosDemo: Usuario[] = [
  {
    id: "U-01",
    nombre: "Lucía Fernández",
    nombreUsuario: "lucia.fernandez",
    rol: "OperadorCoe",
    detalle: "Operadora COE · Turno tarde",
  },
  {
    id: "U-02",
    nombre: "Marcos Sosa",
    nombreUsuario: "marcos.sosa",
    rol: "Cuadrilla",
    detalle: "Cuadrilla 2 · Responsable",
  },
  {
    id: "U-03",
    nombre: "Ramiro Ojeda",
    nombreUsuario: "ramiro.ojeda",
    rol: "Persona",
    detalle: "Vecino · Conductor",
  },
];

/** Una línea de contexto por rol para la pantalla de ingreso. */
export const descripcionPorRol: Record<Rol, string> = {
  Persona:
    "Vecino: avisa cómo está su calle y consulta el estado de las calles.",
  OperadorCoe: "Operadora del COE: ve todo en un mapa y decide qué hacer.",
  Cuadrilla: "Responsable de cuadrilla: ve su tarea y marca el avance.",
};
