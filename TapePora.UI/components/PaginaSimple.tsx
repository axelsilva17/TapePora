import Image from "next/image";

import type { ReactNode } from "react";

/** Marco mínimo para páginas fuera del shell, con marca original + contenido centrado. */
export function PaginaSimple({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className="tp-pagina-simple">
      <div className="tp-marca-simple">
        <Image className="tp-marca-simbolo" src="/recursos/imagenes/tapepora-logo.svg" alt="" aria-hidden="true" draggable={false} width={48} height={48} unoptimized />
        <span className="tp-marca-nombre">TapePoraApp</span>
      </div>
      <div className={className ? `tp-pagina-simple-contenido ${className}` : "tp-pagina-simple-contenido"}>{children}</div>
    </div>
  );
}
