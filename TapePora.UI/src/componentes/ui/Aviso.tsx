import { CheckCircle2, Clock, Info } from "lucide-react";
import type { ReactNode } from "react";

import estilos from "./Aviso.module.css";

/* ---------- Banner informativo ---------- */

type PropsBannerInfo = {
  titulo: string;
  children: ReactNode;
};

export function BannerInfo({ titulo, children }: PropsBannerInfo) {
  return (
    <div className={estilos.bannerInfo}>
      <Info className={estilos.icono} size={16} aria-hidden="true" />
      <div className={estilos.contenido}>
        <p className={estilos.titulo}>{titulo}</p>
        <div className={estilos.texto}>{children}</div>
      </div>
    </div>
  );
}

/* ---------- Banner de éxito ---------- */

type PropsBannerExito = {
  children: ReactNode;
};

export function BannerExito({ children }: PropsBannerExito) {
  return (
    <div className={estilos.bannerExito}>
      <CheckCircle2
        className={estilos.icono}
        size={16}
        aria-hidden="true"
      />
      <div className={estilos.textoExito}>{children}</div>
    </div>
  );
}

/* ---------- Última actualización ---------- */

type PropsUltimaActualizacion = {
  texto: string;
};

export function UltimaActualizacion({ texto }: PropsUltimaActualizacion) {
  return (
    <p className={estilos.ultima}>
      <Clock className={estilos.icono} size={12} aria-hidden="true" />
      {texto}
    </p>
  );
}
