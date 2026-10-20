import estilos from "./EncabezadoPagina.module.css";

type Props = {
  titulo: string;
  descripcion?: string;
};

export function EncabezadoPagina({ titulo, descripcion }: Props) {
  return (
    <div className={estilos.encabezado}>
      <h1 className={estilos.titulo}>{titulo}</h1>
      {descripcion ? <p className={estilos.descripcion}>{descripcion}</p> : null}
    </div>
  );
}
