import { MarcaTapePora } from "./MarcaTapePora";
import estilos from "./CabeceraCuadrilla.module.css";

export function CabeceraCuadrilla() {
  return (
    <header className={estilos.cabecera}>
      <MarcaTapePora />
    </header>
  );
}
