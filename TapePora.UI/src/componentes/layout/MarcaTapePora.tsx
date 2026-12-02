import logo from "../../recursos/imagenes/tapepora-logo.svg";
import estilos from "./MarcaTapePora.module.css";

/** Sello de marca de los encabezados: logo oficial y nombre visible. */
export function MarcaTapePora() {
  return (
    <div className={estilos.marca}>
      <img
        className={estilos.simbolo}
        src={logo}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <span className={estilos.nombre}>TapePora</span>
    </div>
  );
}
