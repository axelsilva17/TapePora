import { obtener } from "./cliente";

/** Forma devuelta por GET /api/usuarios (UsuarioDto del backend). */
export interface UsuarioLista {
  id: string;
  nombreUsuario: string;
  rol: string;
}

/** Lista los usuarios persistidos; el servidor solo autoriza a administradores. */
export function obtenerUsuarios(): Promise<UsuarioLista[]> {
  return obtener<UsuarioLista[]>("/usuarios");
}

/** Cantidad real de vecinos registrados, publicada por el controlador de estadísticas. */
export function obtenerCantidadVecinos(): Promise<number> {
  return obtener<number>("/estadisticas/vecinos-registrados");
}
