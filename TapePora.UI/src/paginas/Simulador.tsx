import { BannerInfo, Boton, EsqueletoPagina } from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./Simulador.module.css";

export function Simulador() {
  const { usuario } = useAutenticacion();
  const cargandoPagina = useCargaSimulada();

  if (cargandoPagina) return <EsqueletoPagina variante="lista" />;

  return (
    <div className={estilos.columna}>
      <header className={estilos.encabezado}>
        <p className={estilos.sesion}>
          Sesión de {usuario?.nombre ?? "Sin datos de sesión"} ·{" "}
          {usuario?.detalle ?? "Sin datos de sesión"}
        </p>
        <h1 className={estilos.titulo}>Simulador de tormenta</h1>
        <p className={estilos.descripcion}>
          Espacio reservado para simulaciones. No genera reportes ni guarda
          datos.
        </p>
      </header>

      <p className={estilos.vacio}>
        No hay datos disponibles. Las simulaciones no crean registros en el
        servidor.
      </p>

      <div className={estilos.acciones}>
        <Boton variante="secundario" to="/">
          Volver al centro de operaciones
        </Boton>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </div>
  );
}
