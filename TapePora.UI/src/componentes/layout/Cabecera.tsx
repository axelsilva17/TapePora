import { MarcaTapePora } from "./MarcaTapePora";
import estilos from "./Cabecera.module.css";

export function Cabecera() {
  return (
    <header className={estilos.cabecera}>
      <MarcaTapePora />
    </header>
  );
}
