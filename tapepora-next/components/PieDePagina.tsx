/** Pie discreto compartido por los shells de la aplicación. */
export function PieDePagina() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
      <p>TapePora · Proyecto integrador · {new Date().getFullYear()}</p>
    </footer>
  );
}
