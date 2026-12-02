import gotaErrorSvg from "../../../public/recursos/copiloto/gota-error.svg?raw";
import gotaPensandoSvg from "../../../public/recursos/copiloto/gota-pensando.svg?raw";
import gotaReposoSvg from "../../../public/recursos/copiloto/gota-reposo.svg?raw";
import gotaSugerenciasSvg from "../../../public/recursos/copiloto/gota-sugerencias.svg?raw";
import estilos from "./Gota.module.css";

export type GotaEstado = "reposo" | "pensando" | "sugerencias" | "error";

const SVG: Record<GotaEstado, string> = {
  reposo: gotaReposoSvg,
  pensando: gotaPensandoSvg,
  sugerencias: gotaSugerenciasSvg,
  error: gotaErrorSvg,
};

export function Gota({ estado, className }: { estado: GotaEstado; className?: string }) {
  const svg = SVG[estado]
    .replace(/aria-label="[^"]*"/, 'aria-label=""')
    .replace("<svg ", `<svg class="gp-estado-${estado}" `);

  return (
    <span
      key={estado}
      className={`${className ?? ""} gota-estado-${estado} ${estilos.gotaInline}`.trim()}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
