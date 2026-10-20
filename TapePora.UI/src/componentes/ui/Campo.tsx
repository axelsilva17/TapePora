import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

import estilos from "./Campo.module.css";

/* ---------- Campo con etiqueta ---------- */

type PropsCampo = {
  etiqueta: string;
  htmlFor?: string;
  children: ReactNode;
};

export function Campo({ etiqueta, htmlFor, children }: PropsCampo) {
  return (
    <div className={estilos.campo}>
      <label className={estilos.etiqueta} htmlFor={htmlFor}>
        {etiqueta}
      </label>
      {children}
    </div>
  );
}

/* ---------- Entrada de texto ---------- */

type PropsEntrada = InputHTMLAttributes<HTMLInputElement>;

export function Entrada({ className, ...props }: PropsEntrada) {
  const clases = [estilos.control, className].filter(Boolean).join(" ");

  return <input className={clases} {...props} />;
}

/* ---------- Área de texto ---------- */

type PropsAreaTexto = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function AreaTexto({ className, ...props }: PropsAreaTexto) {
  const clases = [estilos.areaTexto, className].filter(Boolean).join(" ");

  return <textarea className={clases} {...props} />;
}

/* ---------- Opción de radio ---------- */

type PropsOpcionRadio = {
  nombre: string;
  valor: string;
  titulo: string;
  descripcion?: string;
  seleccionado?: boolean;
  onCambio: () => void;
};

export function OpcionRadio({
  nombre,
  valor,
  titulo,
  descripcion,
  seleccionado = false,
  onCambio,
}: PropsOpcionRadio) {
  const clases = seleccionado
    ? `${estilos.opcion} ${estilos.seleccionada}`
    : estilos.opcion;

  return (
    <label className={clases}>
      <input
        className={estilos.radio}
        type="radio"
        name={nombre}
        value={valor}
        checked={seleccionado}
        onChange={onCambio}
      />
      <span className={estilos.contenido}>
        <span className={estilos.titulo}>{titulo}</span>
        {descripcion ? (
          <span className={estilos.descripcion}>{descripcion}</span>
        ) : null}
      </span>
    </label>
  );
}
