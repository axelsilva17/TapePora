import estilos from "./Medios.module.css";

type PropsMedio = {
  src: string;
  alt: string;
  className?: string;
};

/* ---------- Foto de reporte ---------- */

export function FotoReporte({ src, alt, className }: PropsMedio) {
  const clases = [estilos.foto, className].filter(Boolean).join(" ");

  return <img className={clases} src={src} alt={alt} />;
}

/* ---------- Mapa ilustrativo ---------- */

export function MapaIlustrativo({ src, alt, className }: PropsMedio) {
  const clases = [estilos.mapa, className].filter(Boolean).join(" ");

  return <img className={clases} src={src} alt={alt} />;
}
