import type { Rol, Usuario } from "../tipos/usuario";
import { enviar, obtener } from "./cliente";

/** Forma pública del usuario que devuelve la API. */
export interface UsuarioApi {
  id: string;
  nombreUsuario: string;
  rol: Rol;
}

const detallePorRol: Record<Rol, string> = {
  Persona: "Vecino · Cuenta registrada",
  OperadorCoe: "Operadora COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administración",
};

/** Convierte la respuesta del servidor en el usuario público de la sesión. */
export function aUsuarioPublico(datos: UsuarioApi): Usuario {
  return {
    id: datos.id,
    nombre: datos.nombreUsuario,
    nombreUsuario: datos.nombreUsuario,
    rol: datos.rol,
    detalle: detallePorRol[datos.rol] ?? "",
  };
}

export function iniciarSesionApi(
  nombreUsuario: string,
  clave: string,
  rol: Rol,
): Promise<UsuarioApi> {
  return enviar<UsuarioApi>("/autenticacion/login", {
    nombreUsuario,
    clave,
    rol,
  });
}

export function registrarVecinoApi(datos: {
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  clave: string;
}): Promise<UsuarioApi> {
  return enviar<UsuarioApi>("/autenticacion/registrar", datos);
}

export function obtenerSesionApi(): Promise<UsuarioApi> {
  return obtener<UsuarioApi>("/autenticacion/me");
}

export function cerrarSesionApi(): Promise<{ mensaje: string }> {
  return enviar<{ mensaje: string }>("/autenticacion/salir", {});
}
