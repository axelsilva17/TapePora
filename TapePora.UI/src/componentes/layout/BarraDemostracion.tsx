import { FlaskConical } from "lucide-react";

import estilos from "./BarraDemostracion.module.css";

type Props = {
  /** Texto de contexto de la sección activa. */
  texto: string;
};

export function BarraDemostracion({ texto }: Props) {
  return (
    <div className={estilos.barra}>
      <FlaskConical className={estilos.icono} size={14} aria-hidden="true" />
      <p className={estilos.texto}>{texto}</p>
    </div>
  );
}
