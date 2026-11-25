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
