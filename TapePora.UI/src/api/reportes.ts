// Archivo para hablar con NUESTRA API de reportes (el backend en C#, ReportesControlador).
// Es como el Service del front: la pantalla le pide "guardá este reporte" y no sabe cómo se hace.

// traigo "enviar" de cliente.ts: hace un POST a nuestra API, ya con la dirección y la sesión del usuario.
// No uso fetch directo (como en georef.ts) porque esta es NUESTRA API, y cliente.ts ya está preparado para eso
import { enviar, obtener } from "./cliente";

// Lo que le MANDO al backend. Tiene que coincidir con CrearReporteDto.cs de C#
// (mismos nombres, pero en minúscula: ASP.NET convierte "descripcion" ↔ "Descripcion" solo)
export interface CrearReporte {
  descripcion: string; // el comentario del vecino
  fotoUrl: string | null; // la foto (por ahora null: subir fotos lo hacemos más adelante)
  lat: number; // latitud del punto que marcó en el mapa
  lng: number; // longitud
}

// Lo que el backend me DEVUELVE después de guardar. Coincide con ReporteDto.cs de C#
export interface Reporte {
  id: string; // el Guid que le puso la base de datos
  descripcion: string;
  fotoUrl: string | null;
  estado: string; // "Pendiente" al crearlo (todavía la IA no lo clasificó)
  lat: number | null; // dónde está (en C# es double?, por eso puede venir null)
  lng: number | null;
  nivel: string; // "SinClasificar", "SePuedePasar", "Precaucion" o "NoSePuedePasar"
  direccion: string | null; // la dirección escrita, si la hay
  createdAt: string; // la fecha llega como texto, ej: "2026-11-25T18:37:43"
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
