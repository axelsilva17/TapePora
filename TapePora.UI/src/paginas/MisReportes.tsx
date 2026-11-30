import { useEffect, useState } from "react";

import { numeroReporte, obtenerMisReportes, ubicacionReporte, type Reporte } from "../api/reportes";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { BannerInfo, Boton, Clasificacion, EsqueletoPagina, Tarjeta, type ClasificacionValor } from "../componentes/ui";
import estilos from "./MisReportes.module.css";

const mapaNivel: Record<string, string> = {
  SinClasificar: "Sin clasificar",
  SePuedePasar: "Se puede pasar",
  Precaucion: "Precaución",
  NoSePuedePasar: "No se puede pasar",
};

function etiquetaSeguimiento(reporte: Reporte): string {
  if (reporte.tareaEstado === "Resuelto") return "Resuelta";
  if (reporte.tareaEstado === "EnCamino") return "Cuadrilla en camino";
  if (reporte.tareaEstado === "Libre") return "Tarea asignada";
  if (reporte.estado === "Clasificado") return "Clasificada";
  return "Recibida";
}

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function MisReportes() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    obtenerMisReportes()
      .then((lista) => { if (activo) setReportes(lista); })
      .catch(() => { if (activo) setError("No se pudieron cargar tus reportes."); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  if (cargando) return <EsqueletoPagina variante="lista" />;

  return (
    <div className={estilos.columna}>
      <EncabezadoPagina
        titulo="Mis reportes"
        descripcion="Seguimiento de los reportes que enviaste."
      />

      {error ? (
        <BannerInfo titulo="No se pudieron cargar tus reportes">{error}</BannerInfo>
      ) : reportes.length === 0 ? (
        <div className={estilos.vacio}>
          <div className={estilos.vacioTitulo}>Todavía no hiciste reportes</div>
          <div className={estilos.vacioTexto}>
            Cuando cargues un reporte, vas a ver acá su estado y seguimiento.
          </div>
        </div>
      ) : (
        <ul className={estilos.lista}>
          {reportes.map((reporte) => {
            const nivelUi = mapaNivel[reporte.nivel] ?? "Sin clasificar";
            return (
              <li key={reporte.id}>
                <Tarjeta className={estilos.tarjeta}>
                  {reporte.fotoUrl ? (
                    <img className={estilos.foto} src={reporte.fotoUrl} alt="Foto del reporte" />
                  ) : (
                    <div className={estilos.foto} aria-hidden="true" />
                  )}
                  <div className={estilos.cuerpo}>
                    <p className={estilos.direccion}>{numeroReporte(reporte.numero)} · {ubicacionReporte(reporte)}</p>
                    <p className={estilos.meta}>{formatearFecha(reporte.createdAt)}</p>
                    <p className={estilos.meta}>Seguimiento: {etiquetaSeguimiento(reporte)}</p>
                    {nivelUi !== "Sin clasificar" ? <Clasificacion nivel={nivelUi as ClasificacionValor} /> : <span className={estilos.meta}>Sin clasificar</span>}
                  </div>
                  <div className={estilos.acciones}>
                    <Boton variante="secundario" to={`/reportes/${reporte.id}`}>Ver</Boton>
                  </div>
                </Tarjeta>
              </li>
            );
          })}
        </ul>
      )}

      <Boton to="/nuevo-reporte">Nuevo reporte</Boton>
    </div>
  );
}