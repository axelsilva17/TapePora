export type Rol = "Persona" | "OperadorCoe" | "Cuadrilla";

export interface Usuario {
  id: string;
  nombreUsuario: string;
  rol: Rol;
}
