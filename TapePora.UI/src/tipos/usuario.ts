export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador";

export interface Usuario {
  id: string;
  /** Nombre visible en la interfaz. */
  nombre: string;
  /** Identificador de acceso del usuario. */
  nombreUsuario: string;
  rol: Rol;
  /** Detalle de contexto que muestra el shell: cuadrilla o rol del vecino. */
  detalle: string;
}
