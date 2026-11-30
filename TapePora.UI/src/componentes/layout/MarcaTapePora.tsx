import estilos from "./MarcaTapePora.module.css";

/** Sello de marca de los encabezados: símbolo decorativo y nombre visible. */
export function MarcaTapePora() {
  return (
    <div className={estilos.marca}>
      <svg
        className={estilos.simbolo}
        viewBox="0 0 32 32"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          className={estilos.tile}
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          rx="9"
        />
        <rect
          className={estilos.campo}
          x="3.5"
          y="3.5"
          width="25"
          height="25"
          rx="7"
        />
        <path
          className={estilos.onda}
          d="M7 19.5c2.8-4 5.2-4 8 0s5.2 4 10-1"
        />
        <path
          className={estilos.ondaSuave}
          d="M7 14c2.8-4 5.2-4 8 0s5.2 4 10-1"
        />
        <circle className={estilos.acento} cx="22.5" cy="9" r="1.8" />
      </svg>
      <span className={estilos.nombre}>TapePora</span>
    </div>
  );
}
