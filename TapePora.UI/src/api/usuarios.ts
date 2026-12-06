import { enviar, enviarConMetodo, enviarSinRespuesta, obtener } from "./cliente";

/** Forma devuelta por GET /api/usuarios (UsuarioDto del backend). */
export interface UsuarioLista {
  id: string;
  nombreUsuario: string;
  nombreCompleto?: string | null;
  rol: string; // "Persona" | "OperadorCoe" | "Cuadrilla" | "Administrador"
  activo: boolean;
  cuadrillaId?: string | null;
}

export interface CrearUsuarioPayload {
  nombreUsuario: string;
  nombreCompleto?: string | null;
  contrasena: string;
  rol: string;
  cuadrillaId?: string | null;
}

export interface ActualizarUsuarioPayload {
  nombreUsuario: string;
  nombreCompleto?: string | null;
  rol: string;
  cuadrillaId?: string | null;
  nuevaContrasena?: string | null;
}

/** Lista los usuarios persistidos; el servidor solo autoriza a administradores. */
export function obtenerUsuarios(): Promise<UsuarioLista[]> {
  return obtener<UsuarioLista[]>("/usuarios");
}

/** Cantidad real de vecinos registrados, publicada por el controlador de estadísticas. */
export function obtenerCantidadVecinos(): Promise<number> {
  return obtener<number>("/estadisticas/vecinos-registrados");
}

export function crearUsuario(payload: CrearUsuarioPayload): Promise<UsuarioLista> {
  return enviar<UsuarioLista>("/usuarios", payload);
}

export function actualizarUsuario(
  id: string,
  payload: ActualizarUsuarioPayload,
): Promise<UsuarioLista> {
  return enviarConMetodo<UsuarioLista>(`/usuarios/${id}`, payload, "PUT");
}

export function desactivarUsuario(id: string): Promise<void> {
  return enviarSinRespuesta(`/usuarios/${id}/desactivar`, "PATCH");
}

export function reactivarUsuario(id: string): Promise<void> {
  return enviarSinRespuesta(`/usuarios/${id}/reactivar`, "PATCH");
}