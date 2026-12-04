// Archivo para hablar con NUESTRA API de reportes (el backend en C#, ReportesControlador).
// Es como el Service del front: la pantalla le pide "guardá este reporte" y no sabe cómo se hace.

// traigo "enviar" de cliente.ts: hace un POST a nuestra API, ya con la dirección y la sesión del usuario.
// No uso fetch directo (como en georef.ts) porque esta es NUESTRA API, y cliente.ts ya está preparado para eso
import { enviar, enviarConMetodo, obtener } from "./cliente";
import type { ClasificacionValor } from "../componentes/ui/Pildora";

// Lo que le MANDO al backend. Tiene que coincidir con CrearReporteDto.cs de C#
// (mismos nombres, pero en minúscula: ASP.NET convierte "descripcion" ↔ "Descripcion" solo)
export interface CrearReporte {
  descripcion: string; // el comentario del vecino
  fotoUrl: string | null; // la foto (por ahora null: subir fotos lo hacemos más adelante)
  lat: number; // latitud del punto que marcó en el mapa
  lng: number; // longitud
  direccion?: string | null; // dirección escrita por el vecino, si la indica
}

// Lo que el backend me DEVUELVE después de guardar. Coincide con ReporteDto.cs de C#
export interface Reporte {
  id: string; // el Guid que le puso la base de datos
  numero: number; // número secuencial por orden de llegada (1 = primero)
  descripcion: string;
  fotoUrl: string | null;
  estado: string; // "Pendiente" al crearlo (todavía la IA no lo clasificó)
  lat: number | null; // dónde está (en C# es double?, por eso puede venir null)
  lng: number | null;
  nivel: string; // "SinClasificar", "SePuedePasar", "Precaucion" o "NoSePuedePasar"
  direccion: string | null; // la dirección escrita, si la hay
  createdAt: string; // la fecha llega como texto ISO desde el servidor
  tareaId: string | null;
  tareaEstado: string | null;
  zonaCortadaId?: string | null;
}

// Guarda un reporte nuevo: hace POST /api/reportes con los datos.
// Devuelve una Promise<Reporte>: "te prometo devolverte el reporte ya guardado (con su id)"
export function crearReporte(datos: CrearReporte): Promise<Reporte> {
  // "/reportes" = la ruta del controller ([Route("api/reportes")]); el "/api" lo agrega cliente.ts solo
  return enviar<Reporte>("/reportes", datos);
}

// Trae TODOS los reportes: hace GET /api/reportes.
// Promise<Reporte[]> = "te prometo una LISTA de reportes" (Reporte[] es como List<ReporteDto> en C#)
export function obtenerReportes(): Promise<Reporte[]> {
  return obtener<Reporte[]>("/reportes");
}

export function obtenerMisReportes(): Promise<Reporte[]> {
  return obtener<Reporte[]>("/reportes/mios");
}

// Trae un reporte por su id: hace GET /api/reportes/{id}.
export function obtenerReportePorId(id: string): Promise<Reporte> {
  return obtener<Reporte>("/reportes/" + id);
}

export function clasificacionParaNivel(valor: ClasificacionValor): string {
  switch (valor) {
    case "Se puede pasar":
      return "SePuedePasar";
    case "Precaución":
      return "Precaucion";
    case "No se puede pasar":
      return "NoSePuedePasar";
  }
}

export function actualizarClasificacionReporte(
  id: string,
  nivel: ClasificacionValor,
): Promise<Reporte> {
  return enviarConMetodo<Reporte>(`/reportes/${id}/clasificacion`, {
    nivel: clasificacionParaNivel(nivel),
  }, "PATCH");
}

// Código visible del reporte según su número de llegada (R-001, R-002...).
// El número lo calcula el backend ordenando por fecha de creación.
export function numeroReporte(numero: number | null | undefined): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

// Traduce el nivel del backend a la etiqueta que usa la UI. SinClasificar u otros
// valores desconocidos no tienen clasificación elegida todavía.
export function nivelParaClasificacion(
  nivel: string | null,
): ClasificacionValor | null {
  switch (nivel) {
    case "SePuedePasar":
      return "Se puede pasar";
    case "Precaucion":
      return "Precaución";
    case "NoSePuedePasar":
      return "No se puede pasar";
    default:
      return null;
  }
}

// Ubicación para mostrar: la dirección guardada o, si no hay, las coordenadas reales.
// Nunca se usa la descripción, porque es el comentario del vecino.
export function ubicacionReporte(reporte: Reporte): string {
  const direccion = reporte.direccion?.trim();
  if (direccion) return direccion;

  if (reporte.lat !== null && reporte.lng !== null) {
    return `${reporte.lat.toFixed(6)}, ${reporte.lng.toFixed(6)}`;
  }

  return "Ubicación no disponible";
}

// Datos del reporte que viajan por router state hasta la creación de la tarea.
export type DatosTareaDesdeReporte = {
  reporteId: string;
  fotoUrl: string | null;
  direccion: string | null;
  descripcion: string;
  identificador: string;
  lat: number | null;
  lng: number | null;
  nivel: string | null;
  tareaId?: string | null;
  tareaEstado?: string | null;
};

export function datosTareaDesdeReporte(
  reporte: Reporte,
): DatosTareaDesdeReporte {
  return {
    reporteId: reporte.id,
    fotoUrl: reporte.fotoUrl,
    direccion: ubicacionReporte(reporte),
    descripcion: reporte.descripcion,
    identificador: numeroReporte(reporte.numero),
    lat: reporte.lat,
    lng: reporte.lng,
    nivel: reporte.nivel,
    tareaId: reporte.tareaId,
    tareaEstado: reporte.tareaEstado,
  };
}

// Respuesta paginada del backend
export interface PaginacionReporte {
  items: Reporte[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}

// Trae TODOS los reportes con paginación: hace GET /api/reportes?pagina=1&porPagina=20.
// Funciona con backend paginado (PaginacionReporte) y con backend sin paginación (array crudo).
export async function obtenerReportesPaginados(pagina = 1, porPagina = 20): Promise<PaginacionReporte> {
  const params = new URLSearchParams({
    pagina: String(pagina),
    porPagina: String(porPagina),
  });
  const raw = await obtener<any>(`/reportes?${params.toString()}`);

  // Backend no paginado: devuelve array crudo. Hacemos paginación client-side.
  if (Array.isArray(raw)) {
    const start = (pagina - 1) * porPagina;
    const end = start + porPagina;
    return {
      items: raw.slice(start, end),
      total: raw.length,
      pagina,
      porPagina,
      totalPaginas: Math.ceil(raw.length / porPagina) || 1,
    };
  }

  // Backend paginado: normalizamos con valores por defecto seguros
  return {
    items: Array.isArray(raw?.items) ? raw.items : [],
    total: typeof raw?.total === "number" ? raw.total : 0,
    pagina: typeof raw?.pagina === "number" ? raw.pagina : pagina,
    porPagina: typeof raw?.porPagina === "number" ? raw.porPagina : porPagina,
    totalPaginas:
      typeof raw?.totalPaginas === "number"
        ? raw.totalPaginas
        : Math.ceil((raw?.total ?? 0) / porPagina) || 1,
  };
}

// Trae los reportes del usuario autenticado con paginación
export function obtenerMisReportesPaginados(pagina = 1, porPagina = 20): Promise<PaginacionReporte> {
  const params = new URLSearchParams({
    pagina: String(pagina),
    porPagina: String(porPagina),
  });
  return obtener<PaginacionReporte>(`/reportes/mios?${params.toString()}`);
}

// Sube la foto del reporte al backend (POST /api/reportes/foto) y devuelve la dirección donde quedó.
// File = el archivo que eligió el vecino en el <input type="file">
export async function subirFoto(foto: File): Promise<string> {
  // FormData = un "formulario" armado en código: así se mandan ARCHIVOS (no se puede como JSON)
  const formulario = new FormData();
  // "foto" tiene que llamarse igual que el parámetro del controller: SubirFoto(IFormFile foto, ...)
  formulario.append("foto", foto);

  // fetch directo (no "enviar") porque enviar manda JSON y acá mando un archivo.
  // credentials: "include" = mando la sesión del usuario (el endpoint pide estar logueado)
  const respuesta = await fetch("/api/reportes/foto", {
    method: "POST",
    body: formulario, // ojo: NO pongo "Content-Type", el navegador lo arma solo para FormData
    credentials: "include",
  });

  // si el backend respondió BadRequest (foto muy pesada, formato raro...) corto con error
  if (!respuesta.ok) {
    throw new Error(`No se pudo subir la foto: ${respuesta.status}`);
  }

  // el backend devuelve { url: "/fotos/abc.jpg" }: me quedo solo con la url
  const datos: { url: string } = await respuesta.json();
  return datos.url;
}
