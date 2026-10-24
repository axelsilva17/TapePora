import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import { Tarjeta } from "../../componentes/ui";
import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import estilos from "./MiPerfil.module.css";

export function MiPerfil() {
  const { usuario } = useAutenticacion();

  return (
    <>
      <EncabezadoPagina titulo="Mi perfil" />

      <Tarjeta className={estilos.tarjeta}>
        <h2 className={estilos.nombre}>
          {usuario?.nombre ?? "Responsable de cuadrilla"}
        </h2>
        <p className={estilos.rol}>
          {usuario?.detalle ?? "Sesión de demostración"}
        </p>
        <p className={estilos.texto}>
          Esta pantalla todavía no está disponible. El módulo se habilita en una
          próxima etapa.
        </p>
      </Tarjeta>
    </>
  );
}
