export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla";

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
   * Contraseña de la demostración.
   * No forma parte de la sesión pública: solo vive en el catálogo de cuentas.
   */
  contrasena?: string;
}
