export type GotaEstado = "reposo" | "pensando" | "sugerencias" | "error";

const SVG_SRC: Record<GotaEstado, string> = {
  reposo: "/recursos/copiloto/gota-reposo.svg",
  pensando: "/recursos/copiloto/gota-pensando.svg",
  sugerencias: "/recursos/copiloto/gota-sugerencias.svg",
  error: "/recursos/copiloto/gota-error.svg",
};

/**
 * Gota de Tiky con los SVG originales (`public/recursos/copiloto/gota-*.svg`).
 * `GotaEstado` + clases `gota-estado-*`, `gp-estado-*`; accesible `aria-hidden`.
 */
export function Gota({ estado, className }: { estado: GotaEstado; className?: string }) {
  return (
    <span key={estado} className={`${className ?? ""} gota-estado-${estado}`.trim()} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`gp-estado-${estado}`} src={SVG_SRC[estado]} alt="" width={22} height={22} />
    </span>
  );
}
