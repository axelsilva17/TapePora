import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import estilos from "./Cabecera.module.css";

export function Cabecera() {
  const { usuario } = useAutenticacion();

  return (
    <header className={estilos.cabecera}>
      <h1 className={estilos.titulo}>
        {usuario?.detalle ?? "Centro de Operaciones"}
      </h1>
    </header>
  );
}
