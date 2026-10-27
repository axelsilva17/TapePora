import { useEffect, useState } from "react";

/** A partir de este ancho la navegación se muestra fija al costado. */
const CONSULTA_ESCRITORIO = "(min-width: 900px)";

/**
 * La navegación arranca abierta en escritorio y cerrada en móvil.
 * Al cruzar el breakpoint vuelve al valor por defecto de ese modo.
 */
export function useNavegacionVisible() {
  const [visible, setVisible] = useState(
    () => window.matchMedia(CONSULTA_ESCRITORIO).matches,
  );

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
    const alCambiar = (evento: MediaQueryListEvent) => setVisible(evento.matches);
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  return [visible, setVisible] as const;
}
