import type { MouseEventHandler, ReactNode } from "react";
import { Link } from "react-router-dom";

import estilos from "./Boton.module.css";

type Props = {
  variante?: "primario" | "secundario";
  icono?: ReactNode;
  anchoCompleto?: boolean;
  to?: string;
  type?: "button" | "submit" | "reset";
  onClick?: MouseEventHandler<HTMLElement>;
  disabled?: boolean;
  className?: string;
  ariaPressed?: boolean;
  children: ReactNode;
};

export function Boton({
  variante = "primario",
  icono,
  anchoCompleto = false,
  to,
  type = "button",
  onClick,
  disabled = false,
  className,
  ariaPressed,
  children,
}: Props) {
  const clases = [
    estilos.boton,
    estilos[variante],
    anchoCompleto ? estilos.anchoCompleto : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const contenido = (
    <>
      {icono ? (
        <span className={estilos.icono} aria-hidden="true">
          {icono}
        </span>
      ) : null}
      <span>{children}</span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={clases} onClick={onClick}>
        {contenido}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={clases}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ariaPressed}
    >
      {contenido}
    </button>
  );
}
