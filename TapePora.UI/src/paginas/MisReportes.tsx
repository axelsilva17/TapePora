import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { Boton, EsqueletoPagina } from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./MisReportes.module.css";

export function MisReportes() {
  const cargandoPagina = useCargaSimulada();

  if (cargandoPagina) return <EsqueletoPagina variante="lista" />;

  return (
    <div className={estilos.columna}>
      <EncabezadoPagina
        titulo="Mis reportes"
        descripcion="Reportes enviados desde tu cuenta"
      />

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
        <div className={estilos.vacioTitulo}>No hay reportes guardados</div>
        <div className={estilos.vacioTexto}>
          El servidor todavía no ofrece un filtro de reportes por usuario, por
          eso no se pueden mostrar los reportes de tu cuenta.
        </div>
      </div>

      <Boton to="/nuevo-reporte">Nuevo reporte</Boton>
    </div>
  );
}
