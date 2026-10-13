import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Usuario } from "../tipos/usuario";

interface ValorContexto {
  usuario: Usuario | null;
  iniciarSesion: (usuario: Usuario) => void;
  cerrarSesion: () => void;
}

const Contexto = createContext<ValorContexto | null>(null);

export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const valor = useMemo<ValorContexto>(
    () => ({
      usuario,
      iniciarSesion: setUsuario,
      cerrarSesion: () => setUsuario(null),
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
