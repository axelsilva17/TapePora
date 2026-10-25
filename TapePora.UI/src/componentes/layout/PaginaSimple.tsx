import { Waves } from "lucide-react";
import type { ReactNode } from "react";

import estilos from "./PaginaSimple.module.css";

type Props = {
  children: ReactNode;
  /** Clase extra sobre el contenido: permite ajustar el ancho de cada página. */
  className?: string;
};

/**
 * Marco mínimo para páginas que viven fuera del shell de la aplicación.
 * Muestra la marca y centra el contenido con un ancho por defecto.
 */
export function PaginaSimple({ children, className }: Props) {
  const clases = [estilos.contenido, className].filter(Boolean).join(" ");

  return (
    <div className={estilos.pagina}>
      <div className={estilos.marca}>
        <span className={estilos.simbolo} aria-hidden="true">
          <Waves size={24} strokeWidth={2} />
        </span>
        <span className={estilos.nombreMarca}>TapePorãApp</span>
      </div>
      <div className={clases}>{children}</div>
    </div>
  );
}
