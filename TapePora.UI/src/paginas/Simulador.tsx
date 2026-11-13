import { CloudRain } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  BannerInfo,
  Boton,
  Clasificacion,
  EsqueletoPagina,
  FotoReporte,
  Tarjeta,
} from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import {
  reportesSimulacionDemo,
  type ReporteSimulacionDemo,
} from "../datos/demostracion";
import estilos from "./Simulador.module.css";

/** Espera simulada de la carga de reportes de prueba. */
const TIEMPO_CARGA = 400;

export function Simulador() {
  const { usuario } = useAutenticacion();
  const [cargando, setCargando] = useState(false);
  const [reportes, setReportes] = useState<ReporteSimulacionDemo[] | null>(null);
  const temporizador = useRef<number | null>(null);
  const cargandoPagina = useCargaSimulada();

  useEffect(
    () => () => {
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
    },
    [],
  );

  const cargar = () => {
    setCargando(true);
    temporizador.current = window.setTimeout(() => {
      temporizador.current = null;
      setReportes(reportesSimulacionDemo);
      setCargando(false);
    }, TIEMPO_CARGA);
  };

  const etiquetaBoton = cargando
    ? "Cargando reportes..."
    : reportes
      ? "Volver a cargar reportes de prueba"
      : "Cargar reportes de prueba";

  if (cargandoPagina) return <EsqueletoPagina variante="lista" />;

  return (
    <div className={estilos.columna}>
      <header className={estilos.encabezado}>
        <p className={estilos.sesion}>
          Sesión de {usuario?.nombre ?? "vecino"} ·{" "}
          {usuario?.detalle ?? "Estado real"}
        </p>
        <h1 className={estilos.titulo}>Simulador de tormenta</h1>
        <p className={estilos.descripcion}>
          Carga reportes de prueba para mostrar el sistema funcionando aunque no
          esté lloviendo.
        </p>
      </header>

      <div className={estilos.acciones}>
        <Boton icono={<CloudRain size={14} />} disabled={cargando} onClick={cargar}>
          {etiquetaBoton}
        </Boton>

        {usuario?.rol === "OperadorCoe" ? (
          <Boton variante="secundario" to="/">
            Volver al centro de operaciones
          </Boton>
        ) : null}

        {usuario?.rol === "Persona" ? (
          <Boton variante="secundario" to="/nuevo-reporte">
            Nuevo reporte
          </Boton>
        ) : null}
      </div>

      {reportes ? (
        <div className={estilos.grilla}>
          {reportes.map((reporte) => (
            <Tarjeta key={reporte.id} className={estilos.tarjeta}>
              <FotoReporte
                src="/recursos/figma/foto-reporte.png"
                alt="Foto ilustrativa del reporte"
              />
              <p className={estilos.identificador}>{reporte.id}</p>
              <h2 className={estilos.tituloReporte}>{reporte.direccion}</h2>
              <p className={estilos.meta}>
                {reporte.hora} · IA
              </p>
              <p className={estilos.comentario}>{reporte.comentario}</p>
              <div className={estilos.filaPildora}>
                <Clasificacion nivel={reporte.nivel} />
              </div>
            </Tarjeta>
          ))}
        </div>
      ) : (
        <p className={estilos.vacio}>
          Todavía no cargaste los reportes de prueba.
        </p>
      )}

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </div>
  );
}
