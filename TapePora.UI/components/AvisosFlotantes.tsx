"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

import { EVENTO_AVISO, type AvisoFlotante } from "@/lib/avisoFlotante";

const DURACION_MS = 3500;

const ICONO = { exito: CheckCircle2, error: XCircle, info: Info };

/** Muestra los avisos que llegan con mostrarAviso(). Va una sola vez en el layout. */
export function AvisosFlotantes() {
  const [avisos, setAvisos] = useState<(AvisoFlotante & { saliendo?: boolean })[]>([]);

  useEffect(() => {
    function alLlegar(evento: Event) {
      const aviso = (evento as CustomEvent<AvisoFlotante>).detail;
      // como mucho 3 a la vez, para no tapar la pantalla
      setAvisos((actuales) => [...actuales.slice(-2), aviso]);
      // primero lo marco "saliendo" para que haga la animación y después lo saco
      window.setTimeout(() => setAvisos((actuales) => actuales.map((a) => (a.id === aviso.id ? { ...a, saliendo: true } : a))), DURACION_MS);
      window.setTimeout(() => setAvisos((actuales) => actuales.filter((a) => a.id !== aviso.id)), DURACION_MS + 250);
    }
    window.addEventListener(EVENTO_AVISO, alLlegar);
    return () => window.removeEventListener(EVENTO_AVISO, alLlegar);
  }, []);

  function cerrar(id: number) {
    setAvisos((actuales) => actuales.filter((a) => a.id !== id));
  }

  return (
    <div className="tp-avisos" aria-live="polite" aria-atomic="false">
      {avisos.map((aviso) => {
        const Icono = ICONO[aviso.tipo];
        return (
          <div key={aviso.id} role={aviso.tipo === "error" ? "alert" : "status"} className={`tp-aviso tp-aviso-${aviso.tipo}${aviso.saliendo ? " tp-aviso-saliendo" : ""}`}>
            <Icono size={18} aria-hidden="true" className="tp-aviso-icono" />
            <span className="tp-aviso-texto">{aviso.texto}</span>
            <button type="button" className="tp-aviso-cerrar" onClick={() => cerrar(aviso.id)} aria-label="Cerrar aviso">
              <X size={14} aria-hidden="true" />
            </button>
            {/* barrita que se va achicando: muestra cuánto le queda al aviso */}
            <span className="tp-aviso-tiempo" style={{ animationDuration: `${DURACION_MS}ms` }} aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}
