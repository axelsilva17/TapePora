import estilos from "./PieDePagina.module.css";

/** Pie discreto compartido por los shells de la aplicación. */
export function PieDePagina() {
  return (
    <footer className={estilos.pie}>
      <p className={estilos.texto}>
        TapePora · Proyecto integrador · {new Date().getFullYear()}
      </p>
    </footer>
  );
}
