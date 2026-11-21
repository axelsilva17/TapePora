import type { Usuario } from "../tipos/usuario";
import { usuariosDemo } from "./usuariosDemo";

/**
 * Cuentas de la demostración.
 *
 * Las cuentas del catálogo demo usan una contraseña común. Las cuentas nuevas
 * creadas por vecinos se guardan en `localStorage`, en texto plano: es una
 * demostración sin backend y no debe reutilizarse en producción.
 */

/** Clave de `localStorage` donde viven las cuentas creadas en la demo. */
export const CLAVE_USUARIOS = "tapepora.usuarios";

/** Contraseña compartida por las cuentas de demostración. */
export const CONTRASENA_DEMO = "demo123";

/** Cuenta completa: el usuario visible más su contraseña de demostración. */
export type Cuenta = Usuario & { contrasena: string };

export interface DatosRegistroVecino {
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  contrasena: string;
  confirmarContrasena: string;
}

export type CampoRegistro = keyof DatosRegistroVecino;

export type ErroresRegistro = Partial<Record<CampoRegistro, string>>;

export type ResultadoRegistro =
  | { ok: true; usuario: Cuenta }
  | { ok: false; errores: ErroresRegistro };

/* ---------- Lectura y persistencia ---------- */

function esRol(valor: unknown): valor is Usuario["rol"] {
  return (
    valor === "Persona" ||
    valor === "OperadorCoe" ||
    valor === "Cuadrilla" ||
    valor === "Administrador"
  );
}

/** Comprueba que un valor guardado tenga la forma de una cuenta completa. */
function esCuenta(valor: unknown): valor is Cuenta {
  if (typeof valor !== "object" || valor === null) return false;

  const candidato = valor as Partial<Cuenta>;

  return (
    typeof candidato.id === "string" &&
    typeof candidato.nombre === "string" &&
    typeof candidato.nombreUsuario === "string" &&
    typeof candidato.detalle === "string" &&
    typeof candidato.contrasena === "string" &&
    (candidato.apellido === undefined ||
      typeof candidato.apellido === "string") &&
    esRol(candidato.rol)
  );
}

/** Lee las cuentas creadas en este navegador. Ignora datos dañados. */
export function leerCuentasGuardadas(): Cuenta[] {
  try {
    const guardado = window.localStorage.getItem(CLAVE_USUARIOS);
    if (!guardado) return [];

    const valor: unknown = JSON.parse(guardado);
    return Array.isArray(valor) ? valor.filter(esCuenta) : [];
  } catch {
    return [];
  }
}

/** Persiste las cuentas creadas. Si el almacenamiento falla, no rompe la demo. */
function guardarCuentasGuardadas(cuentas: Cuenta[]): void {
  try {
    window.localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(cuentas));
  } catch {
    // La cuenta no sobrevive al cierre de la pestaña, pero la sesión sigue.
  }
}

/* ---------- Catálogo y autenticación ---------- */

/** Cuentas demo + cuentas guardadas, sin duplicar nombres de usuario. */
export function listarCuentas(): Cuenta[] {
  const cuentasDemo: Cuenta[] = usuariosDemo.map((usuario) => ({
    ...usuario,
    contrasena: CONTRASENA_DEMO,
  }));

  const nombresDemo = new Set(
    cuentasDemo.map((cuenta) => cuenta.nombreUsuario.toLowerCase()),
  );

  const cuentasGuardadas = leerCuentasGuardadas().filter(
    (cuenta) => !nombresDemo.has(cuenta.nombreUsuario.toLowerCase()),
  );

  return [...cuentasDemo, ...cuentasGuardadas];
}

/** Devuelve la cuenta si el usuario y la contraseña coinciden. */
export function autenticar(
  nombreUsuario: string,
  contrasena: string,
): Cuenta | null {
  const buscado = nombreUsuario.trim().toLowerCase();

  const cuenta = listarCuentas().find(
    (candidata) => candidata.nombreUsuario.toLowerCase() === buscado,
  );

  if (!cuenta || cuenta.contrasena !== contrasena) return null;
  return cuenta;
}

function existeNombreUsuario(nombreUsuario: string): boolean {
  const buscado = nombreUsuario.toLowerCase();

  return listarCuentas().some(
    (cuenta) => cuenta.nombreUsuario.toLowerCase() === buscado,
  );
}

/* ---------- Registro de vecinos ---------- */

function crearId(): string {
  const marca = Date.now().toString(36).toUpperCase();
  const sufijo = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `U-${marca}-${sufijo}`;
}

/** Valida y guarda una cuenta nueva. Solo se usa para el rol Vecino. */
export function registrarVecino(
  datos: DatosRegistroVecino,
): ResultadoRegistro {
  const nombre = datos.nombre.trim();
  const apellido = datos.apellido.trim();
  const nombreUsuario = datos.nombreUsuario.trim();
  const errores: ErroresRegistro = {};

  if (!nombre) errores.nombre = "Ingresá tu nombre.";
  if (!apellido) errores.apellido = "Ingresá tu apellido.";

  if (!nombreUsuario) {
    errores.nombreUsuario = "Ingresá un nombre de usuario.";
  } else if (existeNombreUsuario(nombreUsuario)) {
    errores.nombreUsuario = "Ese nombre de usuario ya está en uso.";
  }

  if (!datos.contrasena) {
    errores.contrasena = "Ingresá una contraseña.";
  }

  if (!datos.confirmarContrasena) {
    errores.confirmarContrasena = "Repetí la contraseña.";
  } else if (
    datos.contrasena &&
    datos.confirmarContrasena !== datos.contrasena
  ) {
    errores.confirmarContrasena = "Las contraseñas no coinciden.";
  }

  if (Object.keys(errores).length > 0) {
    return { ok: false, errores };
  }

  const nuevaCuenta: Cuenta = {
    id: crearId(),
    nombre: `${nombre} ${apellido}`,
    apellido,
    nombreUsuario: nombreUsuario.toLowerCase(),
    rol: "Persona",
    detalle: "Vecino · Cuenta local",
    contrasena: datos.contrasena,
  };

  guardarCuentasGuardadas([...leerCuentasGuardadas(), nuevaCuenta]);

  return { ok: true, usuario: nuevaCuenta };
}

/** Recorta la cuenta a la forma pública que se guarda en la sesión. */
export function comoUsuario(cuenta: Cuenta): Usuario {
  return {
    id: cuenta.id,
    nombre: cuenta.nombre,
    nombreUsuario: cuenta.nombreUsuario,
    rol: cuenta.rol,
    detalle: cuenta.detalle,
  };
}
