"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Tema = "claro" | "oscuro";

// la misma clave la lee el script del layout antes de pintar, para que no parpadee en claro
export const CLAVE_TEMA = "tp-tema";
const EVENTO_TEMA = "tp:tema";

// el tema "vive" en el atributo data-tema del <html>; React solo lo lee
function leerTema(): Tema {
  return document.documentElement.dataset.tema === "oscuro" ? "oscuro" : "claro";
}

function suscribirse(avisar: () => void) {
  window.addEventListener(EVENTO_TEMA, avisar);
  return () => window.removeEventListener(EVENTO_TEMA, avisar);
}

/** Botón para pasar de modo claro a oscuro. Guarda la elección en el navegador. */
export function BotonTema() {
  // en el servidor no hay <html> que leer, así que ahí siempre es "claro"
  const tema = useSyncExternalStore(suscribirse, leerTema, () => "claro" as Tema);

  function alternar() {
    const nuevo: Tema = tema === "oscuro" ? "claro" : "oscuro";
    if (nuevo === "oscuro") document.documentElement.dataset.tema = "oscuro";
    else delete document.documentElement.dataset.tema;
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo);
    } catch {
      // si el navegador no deja guardar, igual cambia por esta vez
    }
    window.dispatchEvent(new Event(EVENTO_TEMA));
  }

  const etiqueta = tema === "oscuro" ? "Modo claro" : "Modo oscuro";
  return (
    <button type="button" className="tp-cerrar-sesion" onClick={alternar} aria-label={`Cambiar a ${etiqueta.toLowerCase()}`}>
      {tema === "oscuro" ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
      {etiqueta}
    </button>
  );
}
