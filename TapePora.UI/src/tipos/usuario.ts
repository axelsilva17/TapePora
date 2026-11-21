export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador";

export interface Usuario {
  id: string;
  /** Nombre visible en la interfaz. */
  nombre: string;
  /** Identificador de acceso dentro de la demostración. */
  nombreUsuario: string;
  rol: Rol;
  /** Detalle de contexto que muestra el shell: turno, cuadrilla o rol del vecino. */
  detalle: string;
  /** Apellido del usuario. Solo lo usan las cuentas registradas por vecinos. */
  apellido?: string;
  /**
   * Campo heredado del catálogo local.
   * Nunca forma parte de la sesión pública ni llega al servidor.
   */
  contrasena?: string;
}
