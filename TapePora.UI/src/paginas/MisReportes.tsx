import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  Clasificacion,
  EsqueletoPagina,
  FotoReporte,
  UltimaActualizacion,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import { misReportesDemo, type MisReporteDemo } from "../datos/demostracion";
import estilos from "./MisReportes.module.css";

type Pestana = "Pendientes" | "Clasificados" | "Todos";

const opcionesPestanas: Pestana[] = ["Pendientes", "Clasificados", "Todos"];

export function MisReportes() {
  const [filtro, setFiltro] = useState<Pestana>("Pendientes");
  const [reportes] = useState<MisReporteDemo[]>(misReportesDemo);
  const cargandoPagina = useCargaSimulada();

  const reportesFiltrados = useMemo(
    () =>
      reportes.filter((reporte) => {
        if (filtro === "Pendientes") return reporte.pendiente;
        if (filtro === "Clasificados") return !reporte.pendiente;
        return true;
      }),
    [filtro, reportes],
  );

  if (cargandoPagina) return <EsqueletoPagina variante="lista" />;

  if (reportesFiltrados.length === 0)
    return (
      <div className={estilos.vacio}>
        <div className={estilos.vacioIcono}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <line x1="12" y1="2" x2="12" y2="22" />
          </svg>
        </div>
        <div className={estilos.vacioTitulo}>No tenés reportes aún</div>
        <div className={estilos.vacioTexto}>
          Sacá una foto desde el módulo Nuevo reporte para aparecer aquí.
        </div>
      </div>
    );

  return (
    <div className={estilos.columna}>
      <EncabezadoPagina
        titulo="Mis reportes"
        descripcion="Lista de tus reportes con foto, dirección y estado"
      />
      <UltimaActualizacion texto="Última actualización: 14:35:05 · cada 10 s" />

      {/* Pestañas de filtro */}
      <div className={estilos.pestanas}>
        {opcionesPestanas.map((opcion) => (
          <button
            key={opcion}
            type="button"
            className={
              filtro === opcion
                ? `${estilos.pestana} ${estilos.pestanaActivo}`
                : estilos.pestana
            }
            onClick={() => setFiltro(opcion)}
            aria-pressed={filtro === opcion}
          >
            {opcion}
          </button>
        ))}
      </div>

      {/* Lista de tarjetas */}
      <ul className={estilos.lista}>
        {reportesFiltrados.map((reporte) => (
          <li key={reporte.id} className={estilos.tarjeta}>
            <FotoReporte
              src={reporte.foto}
              alt="Foto del reporte"
              className={estilos.foto}
            />
            <div className={estilos.cuerpo}>
              <div className={estilos.direccion}>{reporte.direccion}</div>
              <div className={estilos.meta}>
                <span>📍 {reporte.fecha}</span>
                <span>💬 {reporte.comentario || "—"}</span>
              </div>
              <Clasificacion nivel={reporte.clasificacion} />
            </div>
            <div className={estilos.acciones}>
              <Link to="/nuevo-reporte" className={estilos.accion}>
                Crear tarea
              </Link>
              <Link to={`/reportes/mis#${reporte.id}`} className={estilos.accion}>
                Ver detalle
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
