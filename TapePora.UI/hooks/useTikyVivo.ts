"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { EVENTO_TIKY_ERROR, EVENTO_TIKY_FESTEJO } from "@/lib/avisoFlotante";

// Gestos que Tiky hace solo, cada tanto, para que se sienta vivo (como la lechuza de Duolingo)
const GESTOS_SOLO = ["tiky-salto", "tiky-saludo", "tiky-salto"] as const;
const FRASES_FESTEJO = ["¡Bien ahí!", "¡Genial!", "¡Eso!", "¡Joya!", "¡Vamos!"];
const FRASES_ERROR = ["Uy…", "¡Ups!", "Algo falló"];
const TODAS_LAS_CLASES = ["tiky-salto", "tiky-saludo", "tiky-festejo", "tiky-nervioso"];

function alAzar<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

/**
 * Le da vida al botón de Tiky:
 * - los ojos siguen al mouse,
 * - cada 7 a 14 s salta o saluda solo,
 * - festeja cuando sale bien una acción y se pone nervioso cuando falla.
 * Las animaciones son CSS (tapepora-ux.css); acá solo pongo y saco clases.
 */
export function useTikyVivo(
  botonRef: RefObject<HTMLButtonElement | null>,
  ocupado: () => boolean,
): { frase: string | null; gesto: (clase: string, ms?: number) => void } {
  const [frase, setFrase] = useState<string | null>(null);
  const temporizadorGesto = useRef(0);
  const temporizadorFrase = useRef(0);

  // pone una clase de animación un rato y después la saca
  function gesto(clase: string, ms = 900) {
    const boton = botonRef.current;
    if (!boton) return;
    window.clearTimeout(temporizadorGesto.current);
    boton.classList.remove(...TODAS_LAS_CLASES);
    // forzar un reflow para que la animación arranque de nuevo aunque sea la misma clase
    void boton.offsetWidth;
    boton.classList.add(clase);
    temporizadorGesto.current = window.setTimeout(() => boton.classList.remove(clase), ms);
  }

  function decir(texto: string) {
    window.clearTimeout(temporizadorFrase.current);
    setFrase(texto);
    temporizadorFrase.current = window.setTimeout(() => setFrase(null), 1800);
  }

  useEffect(() => {
    // si la persona pidió menos movimiento, el CSS ya apaga los saltos; el globito igual aparece
    let vivo = true;
    let espera = 0;
    let cuadro = 0;

    // ---- gestos solos, cada 7 a 14 segundos ----
    function programar() {
      espera = window.setTimeout(() => {
        if (!vivo) return;
        if (!ocupado()) gesto(alAzar(GESTOS_SOLO), 900);
        programar();
      }, 7000 + Math.random() * 7000);
    }
    programar();

    // ---- los ojos siguen al mouse ----
    // uso las mismas variables (--mx/--my) que el arrastre; solo las escribo si no lo están arrastrando
    function alMoverMouse(evento: PointerEvent) {
      if (cuadro) return;
      cuadro = window.requestAnimationFrame(() => {
        cuadro = 0;
        const boton = botonRef.current;
        if (!boton || ocupado()) return;
        const r = boton.getBoundingClientRect();
        const dx = evento.clientX - (r.left + r.width / 2);
        const dy = evento.clientY - (r.top + r.height / 2);
        const distancia = Math.hypot(dx, dy) || 1;
        // cuanto más lejos, más mira hacia ese lado (como máximo 2.5 px, el borde del ojo)
        const fuerza = Math.min(distancia / 160, 1) * 2.5;
        boton.style.setProperty("--mx", ((dx / distancia) * fuerza).toFixed(2));
        boton.style.setProperty("--my", ((dy / distancia) * fuerza).toFixed(2));
      });
    }
    window.addEventListener("pointermove", alMoverMouse);

    // ---- reacciona a los avisos de la app ----
    function alFestejar() {
      gesto("tiky-festejo", 1300);
      decir(alAzar(FRASES_FESTEJO));
    }
    function alFallar() {
      gesto("tiky-nervioso", 900);
      decir(alAzar(FRASES_ERROR));
    }
    window.addEventListener(EVENTO_TIKY_FESTEJO, alFestejar);
    window.addEventListener(EVENTO_TIKY_ERROR, alFallar);

    return () => {
      vivo = false;
      window.clearTimeout(espera);
      window.clearTimeout(temporizadorGesto.current);
      window.clearTimeout(temporizadorFrase.current);
      window.cancelAnimationFrame(cuadro);
      window.removeEventListener("pointermove", alMoverMouse);
      window.removeEventListener(EVENTO_TIKY_FESTEJO, alFestejar);
      window.removeEventListener(EVENTO_TIKY_ERROR, alFallar);
    };
    // gesto/decir usan refs, no hace falta repetir el efecto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { frase, gesto };
}
