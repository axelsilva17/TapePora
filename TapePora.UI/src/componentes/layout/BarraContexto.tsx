import { Info } from "lucide-react";

import estilos from "./BarraContexto.module.css";

type Props = {
  texto: string;
};

export function BarraContexto({ texto }: Props) {
  return (
    <div className={estilos.barra}>
      <Info className={estilos.icono} size={14} aria-hidden="true" />
      <p className={estilos.texto}>{texto}</p>
    </div>
  );
}
