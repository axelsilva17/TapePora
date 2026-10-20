import type { HTMLAttributes } from "react";

import estilos from "./Tarjeta.module.css";

type Props = HTMLAttributes<HTMLDivElement>;

export function Tarjeta({ className, children, ...props }: Props) {
  const clases = [estilos.tarjeta, className].filter(Boolean).join(" ");

  return (
    <div className={clases} {...props}>
      {children}
    </div>
  );
}
