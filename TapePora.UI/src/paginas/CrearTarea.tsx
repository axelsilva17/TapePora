import { Send } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import {
  AreaTexto,
  BannerExito,
  BannerInfo,
  Boton,
  Campo,
  ChipCorte,
  Clasificacion,
  Entrada,
  EsqueletoPagina,
  EstadoTarea,
  FotoReporte,
  MapaIlustrativo,
  OpcionRadio,
  Tarjeta,
  UltimaActualizacion,
} from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import { reporteDemo } from "../datos/demostracion";
import estilos from "./CrearTarea.module.css";

const cuadrillas = [
  {
    id: "Cuadrilla 1",
    descripcion: "En camino · T-010 · Belgrano 1400",
  },
  {
    id: "Cuadrilla 2",
    descripcion: "Libre al asignar · Responsable: Marcos Sosa",
  },
  {
    id: "Cuadrilla 3",
    descripcion: "Libre · Sin tarea asignada",
  },
] as const;

const INSTRUCCIONES =
  "Verificar el nivel del agua y despejar residuos de los desagües si es seguro. Mantener el corte C-003 y comunicar el resultado al COE.";

export function CrearTarea() {
  const navigate = useNavigate();
  const [cuadrillaElegida, setCuadrillaElegida] = useState("Cuadrilla 2");
  const cargando = useCargaSimulada();

  if (cargando) return <EsqueletoPagina variante="formulario" />;

  return (
    <>
      <div className={estilos.encabezado}>
        <EncabezadoPagina
          titulo="Crear y asignar tarea"
          descripcion="La asignación la decide el operador. Revisá el reporte de origen y elegí una cuadrilla."
        />
        <UltimaActualizacion texto="Última actualización: 14:38:05 · cada 10 s" />
      </div>

      <BannerExito>
        T-012 asignada manualmente a Cuadrilla 2 · 14:38 · Estado inicial:
        Libre.
      </BannerExito>

      <div className={estilos.grilla}>
        <Tarjeta className={estilos.reporte}>
          <div className={estilos.cabeceraReporte}>
            <h2 className={estilos.tituloTarjeta}>
              Reporte de origen {reporteDemo.id}
            </h2>
            <Clasificacion nivel={reporteDemo.nivel} />
          </div>

          <p className={estilos.direccion}>{reporteDemo.direccion}</p>

          <FotoReporte
            src="/recursos/figma/foto-reporte.png"
            alt="Foto ilustrativa del reporte"
          />

          <p className={estilos.fuente}>{reporteDemo.fuente}</p>

          <div className={estilos.comentario}>
            <p className={estilos.etiquetaComentario}>Comentario original</p>
            <p className={estilos.textoComentario}>{reporteDemo.comentario}</p>
          </div>

          <MapaIlustrativo
            src="/recursos/figma/mapa-crear.png"
            alt="Mapa ilustrativo de Corrientes con el corte C-003"
          />

          <ChipCorte>C-003 · Corte COE vigente</ChipCorte>

          <Boton
            variante="secundario"
            to="/reportes/R-024/revisar"
            anchoCompleto
          >
            Consultar reporte completo
          </Boton>
        </Tarjeta>

        <Tarjeta className={estilos.formulario}>
          <div className={estilos.cabeceraTarea}>
            <h2 className={estilos.tituloTarjeta}>Tarea T-012</h2>
            <div className={estilos.estadoTarea}>
              <EstadoTarea estado="Asignada" />
              <span className={estilos.estadoSecundario}>· Libre</span>
            </div>
          </div>

          <div className={estilos.campos}>
            <Campo etiqueta="Descripción" htmlFor="tarea-descripcion">
              <Entrada
                id="tarea-descripcion"
                defaultValue="Verificar anegamiento y despejar la esquina"
              />
            </Campo>

            <Campo etiqueta="Ubicación" htmlFor="tarea-ubicacion">
              <Entrada
                id="tarea-ubicacion"
                defaultValue="Av. Independencia y Chacabuco"
              />
            </Campo>

            <fieldset className={estilos.grupoRadios}>
              <legend className={estilos.legenda}>
                Cuadrilla · selección manual
              </legend>
              {cuadrillas.map((cuadrilla) => (
                <OpcionRadio
                  key={cuadrilla.id}
                  nombre="cuadrilla"
                  valor={cuadrilla.id}
                  titulo={cuadrilla.id}
                  descripcion={cuadrilla.descripcion}
                  seleccionado={cuadrillaElegida === cuadrilla.id}
                  onCambio={() => setCuadrillaElegida(cuadrilla.id)}
                />
              ))}
            </fieldset>

            <Campo etiqueta="Instrucciones para la cuadrilla" htmlFor="tarea-instrucciones">
              <AreaTexto id="tarea-instrucciones" defaultValue={INSTRUCCIONES} />
            </Campo>
          </div>

          <p className={estilos.nota}>
            No hay asignación automática. La cuadrilla actualiza el avance; el
            COE decide sobre los cortes.
          </p>

          <div className={estilos.acciones}>
            <Boton
              icono={<Send size={14} />}
              anchoCompleto
              onClick={() => navigate("/tareas")}
            >
              Confirmar asignación
            </Boton>
            <Boton variante="secundario" to="/tareas" anchoCompleto>
              Ver T-012 en gestión de tareas
            </Boton>
          </div>
        </Tarjeta>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </>
  );
}
