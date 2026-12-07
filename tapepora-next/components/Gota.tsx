import { SVG, type GotaEstado } from "@/lib/gotaSvg";

export type { GotaEstado };

export function Gota({ estado, className }: { estado: GotaEstado; className?: string }) {
  const svg = SVG[estado]
    .replace(/aria-label="[^"]*"/, 'aria-label=""')
    .replace("<svg ", `<svg class="gp-estado-${estado}" `);

  return (
    <span
      key={estado}
      className={`${className ?? ""} gota-estado-${estado} gotaInline`.trim()}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
