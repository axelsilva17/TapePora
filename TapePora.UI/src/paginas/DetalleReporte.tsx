import { ArrowLeft, MapPin } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  Clasificacion,
  EsqueletoPagina,
  Tarjeta,
  UltimaActualizacion,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./DetalleReporte.module.css";

export function DetalleReporte() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const identificador = id ?? "R-024";
  const cargando = useCargaSimulada();

  if (cargando) return <EsqueletoPagina variante="detalle" />;

  return (
    <div className={estilos.columna}>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo={`Detalle del reporte ${identificador}`}
          descripcion="Foto, ubicación y clasificación del reporte recibido."
        />
        <UltimaActualizacion texto="Última actualización: 14:35:05 · cada 10 s" />
      </div>

      <Tarjeta className={estilos.fichaRow}>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Clasificación actual</span>
          <Clasificacion nivel="Precaución" />
        </div>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Corregida</span>
          <span className={estilos.fichaValor}>No</span>
        </div>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Estado</span>
          <span className={estilos.fichaValor}>Clasificado</span>
        </div>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Vencido</span>
          <span className={estilos.fichaValor}>No</span>
        </div>
      </Tarjeta>

      <Tarjeta className={estilos.ubicacion}>
        <span className={estilos.fichaLabel}>Ubicación</span>
        <p className={estilos.valor}>
          Av. Independencia y Chacabuco · Corrientes, Argentina
        </p>
        <span className={estilos.fichaLabel}>Comentario del vecino</span>
        <p className={estilos.comentario}>
          “Hay agua acumulada en toda la esquina. No se distingue el cordón de la
          vereda.”
        </p>
      </Tarjeta>

      <Tarjeta className={estilos.fichaRow}>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Fecha</span>
          <span className={estilos.fichaValor}>08 oct 2026</span>
        </div>
        <div className={estilos.fichaItem}>
          <span className={estilos.fichaLabel}>Hora</span>
          <span className={estilos.fichaValor}>14:32</span>
        </div>
      </Tarjeta>

      <div className={estilos.acciones}>
        <Boton
          variante="secundario"
          anchoCompleto
          icono={<MapPin size={14} />}
        >
          Ver en mapa
        </Boton>
        <Boton
          anchoCompleto
          icono={<ArrowLeft size={14} />}
          onClick={() => navigate(-1)}
        >
          Volver
        </Boton>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una inteligencia
        artificial que puede equivocarse. TapePorãApp no reemplaza a Defensa
        Civil ni a los servicios de emergencia.
      </BannerInfo>
    </div>
  );
}