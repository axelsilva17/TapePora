import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import estilos from "./CabeceraCuadrilla.module.css";

export function CabeceraCuadrilla() {
  const { usuario } = useAutenticacion();

  return (
    <header className={estilos.cabecera}>
      <h1 className={estilos.titulo}>
        {usuario?.detalle ?? "Cuadrilla"}
      </h1>
    </header>
  );
}
