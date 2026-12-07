import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  aUsuarioPublico,
  cerrarSesionApi,
  obtenerSesionApi,
} from "../api/autenticacion";
import { EVENTO_SESION_EXPIRADA } from "../api/cliente";
import type { Usuario } from "../tipos/usuario";

interface ValorContexto {
  usuario: Usuario | null;
  iniciarSesion: (usuario: Usuario) => void;
  cerrarSesion: () => void;
}

const Contexto = createContext<ValorContexto | null>(null);

/** Clave de la sesión dentro de `sessionStorage`. Nunca guarda tokens. */
const CLAVE_SESION = "tapepora.sesion";

/** Comprueba que el valor guardado tenga la forma de un `Usuario`. */
function esUsuario(valor: unknown): valor is Usuario {
  if (typeof valor !== "object" || valor === null) return false;

  const candidato = valor as Partial<Usuario>;

  return (
    typeof candidato.id === "string" &&
    typeof candidato.nombre === "string" &&
    typeof candidato.nombreUsuario === "string" &&
    typeof candidato.detalle === "string" &&
    (candidato.rol === "Persona" ||
      candidato.rol === "OperadorCoe" ||
      candidato.rol === "Cuadrilla" ||
      candidato.rol === "Administrador")
  );
}

/** Lee la sesión guardada. Si falta o está dañada, no hay sesión. */
function leerSesion(): Usuario | null {
  try {
    const guardado = window.sessionStorage.getItem(CLAVE_SESION);
    if (!guardado) return null;

    const valor: unknown = JSON.parse(guardado);
    return esUsuario(valor) ? valor : null;
  } catch {
    return null;
  }
}

/** Guarda la sesión. Un almacenamiento bloqueado no debe romper el ingreso. */
function guardarSesion(usuario: Usuario): void {
  try {
    window.sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
  } catch {
    // La sesión sigue activa en memoria aunque no se pueda persistir.
  }
}

/** Borra la sesión guardada. */
function borrarSesion(): void {
  try {
    window.sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    // Sin persistencia no hay nada que borrar.
  }
}

export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerSesion);

  // La cookie httpOnly es la fuente de verdad: al cargar se refresca el usuario público.
  useEffect(() => {
    let activo = true;

    obtenerSesionApi()
      .then((respuesta) => {
        if (!activo) return;
        const actualizado = aUsuarioPublico(respuesta);
        guardarSesion(actualizado);
        setUsuario(actualizado);
      })
      .catch(() => {
        if (!activo) return;
        borrarSesion();
        setUsuario(null);
      });

    return () => {
      activo = false;
    };
  }, []);

  // Un 401 en cualquier llamada HTTP invalida la sesión local. Es idempotente:
  // dejar el usuario en null dos veces no tiene efecto adicional.
  useEffect(() => {
    function alExpirarSesion() {
      borrarSesion();
      setUsuario(null);
    }

    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);

    return () => {
      window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
    };
  }, []);

  const valor = useMemo<ValorContexto>(
    () => ({
      usuario,
      iniciarSesion: (nuevoUsuario) => {
        guardarSesion(nuevoUsuario);
        setUsuario(nuevoUsuario);
      },
      cerrarSesion: () => {
        void cerrarSesionApi().catch(() => undefined);
        borrarSesion();
        setUsuario(null);
      },
    }),
    [usuario],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAutenticacion() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useAutenticacion debe usarse dentro de ProveedorAutenticacion");
  return valor;
}
