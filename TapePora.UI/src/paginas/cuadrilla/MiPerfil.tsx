import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import { Tarjeta } from "../../componentes/ui";
import estilos from "./MiPerfil.module.css";

export function MiPerfil() {
  return (
    <>
      <EncabezadoPagina titulo="Mi perfil" />

      <Tarjeta className={estilos.tarjeta}>
        <h2 className={estilos.nombre}>Marcos Sosa</h2>
        <p className={estilos.rol}>Cuadrilla 2 · Responsable</p>
        <p className={estilos.texto}>
          Esta pantalla todavía no está disponible. El módulo se habilita en una
          próxima etapa.
        </p>
      </Tarjeta>
    </>
  );
}
