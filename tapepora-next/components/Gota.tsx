export type GotaEstado = "reposo" | "pensando" | "sugerencias" | "error";

/** Gota de Tiky. SVG inline (la versión original carga assets SVG raw; aquí una gota accesible). */
export function Gota({ estado, className }: { estado: GotaEstado; className?: string }) {
  const accent =
    estado === "error" ? "#D93025" : estado === "sugerencias" ? "#087D46" : estado === "pensando" ? "#F9AA28" : "#1A73E8";
  return (
    <span className={`inline-block ${className ?? ""} gota-estado-${estado}`.trim()} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" role="img" aria-label="">
        <path d="M12 3 C12 3 5 11 5 15.5 A7 7 0 0 0 19 15.5 C19 11 12 3 12 3 Z" fill={accent} opacity="0.9" />
        <circle cx="9.5" cy="14.5" r="1.4" fill="#FFFFFF" opacity="0.65" />
        {estado === "pensando" && <circle cx="17" cy="7" r="1.2" fill="#F9AA28" />}
        {estado === "sugerencias" && <circle cx="18" cy="17" r="1.4" fill="#087D46" />}
        {estado === "error" && <path d="M16 6 L21 11 M21 6 L16 11" stroke="#D93025" strokeWidth="1.5" />}
      </svg>
    </span>
  );
}
