// Esqueleto de carga: en vez de "Cargando…" muestro la forma de una lista
// con rectángulos grises que brillan, así parece que ya está llegando.

/** Lista de filas falsas mientras cargan los datos. */
export function EsqueletoLista({ filas = 4, etiqueta = "Cargando…" }: { filas?: number; etiqueta?: string }) {
  return (
    <div className="tp-esqueleto-lista" role="status" aria-busy="true" aria-label={etiqueta}>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="tp-esqueleto-fila" aria-hidden="true">
          <div className="tp-esqueleto" style={{ width: 40, height: 40, borderRadius: 999, flex: "0 0 auto" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
            {/* anchos distintos para que no se vea todo igual */}
            <div className="tp-esqueleto" style={{ height: 12, width: `${55 + ((i * 17) % 35)}%` }} />
            <div className="tp-esqueleto" style={{ height: 10, width: `${30 + ((i * 23) % 30)}%` }} />
          </div>
          <div className="tp-esqueleto" style={{ width: 72, height: 24, borderRadius: 999, flex: "0 0 auto" }} />
        </div>
      ))}
    </div>
  );
}
