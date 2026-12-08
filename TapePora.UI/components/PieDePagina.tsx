/** Pie discreto compartido por los shells de la aplicación. */
export function PieDePagina() {
  return (
    <footer className="tp-pie">
      <p className="tp-pie-texto">TapePora · Proyecto integrador · {new Date().getFullYear()}</p>
    </footer>
  );
}
