type Props = {
  /** Título de la página que todavía no tiene módulo implementado. */
  titulo: string;
};

export function EnConstruccion({ titulo }: Props) {
  return (
    <section className="pagina" aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina" className="pagina__titulo">
        {titulo}
      </h1>
      <p className="pagina__descripcion">
        Esta pantalla todavía no está disponible. El módulo se habilita en una
        próxima etapa del centro de operaciones.
      </p>
    </section>
  );
}
