import { FlaskConical } from "lucide-react";

import estilos from "./BarraDemostracion.module.css";

const TEXTO_POR_DEFECTO =
  "Datos ficticios · Etapa 14:37 · 3 cortes vigentes · 08 oct 2026";

type Props = {
  /** Texto de contexto; por defecto usa el estado de demostración del COE. */
  texto?: string;
};

export function BarraDemostracion({ texto = TEXTO_POR_DEFECTO }: Props) {
  return (
    <div className={estilos.barra}>
      <FlaskConical className={estilos.icono} size={14} aria-hidden="true" />
      <p className={estilos.texto}>{texto}</p>
    </div>
  );
}
