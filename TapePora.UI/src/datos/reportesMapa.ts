// traigo el tipo de nivel de calle que ya usa el resto del sistema:
// "Se puede pasar" | "Precaución" | "No se puede pasar"
// así mis reportes del mapa usan los mismos 3 valores que las otras pantallas.
import type { NivelCallesDemo } from "./demostracion";

// forma que tiene un reporte que se dibuja en el mapa (como una clase/DTO en C#, pero solo datos)
export type ReporteMapa = {
  id: string; // código del reporte, por ejemplo "R-101"
  direccion: string; // calle y altura, como la escribió el vecino
  nivel: NivelCallesDemo; // clasificación de la IA: define el color del semáforo
  comentario: string; // lo que escribió el vecino al reportar
  hora: string; // hora en que se hizo el reporte
  lat: number; // latitud: posición norte-sur (negativa = al sur del ecuador)
  lng: number; // longitud: posición este-oeste (negativa = al oeste de Greenwich)
};

// lista de reportes de prueba para el mapa (seed data, como en el Bloque 1).
// Las coordenadas las saqué de la API Georef (apis.datos.gob.ar/georef) buscando cada dirección
// en Corrientes Capital. Más adelante la app las va a pedir sola.
export const reportesMapaDemo: ReporteMapa[] = [
  {
    id: "R-101",
    direccion: "Chacabuco 960",
    nivel: "No se puede pasar",
    comentario:
      "Hay agua acumulada en toda la esquina. No se distingue el cordón de la vereda.",
    hora: "14:32",
    lat: -27.470498,
    lng: -58.812526,
  },
  {
    id: "R-102",
    direccion: "Belgrano 1400",
    nivel: "Precaución",
    comentario: "El desagüe está tapado y el agua llega a media calzada.",
    hora: "14:35",
    lat: -27.472381,
    lng: -58.833574,
  },
  {
    id: "R-103",
    direccion: "San Martín 1500",
    nivel: "Se puede pasar",
    comentario:
      "Hay un poco de agua en el cordón, pero la calzada está despejada.",
    hora: "14:38",
    lat: -27.470272,
    lng: -58.832053,
  },
  {
    id: "R-104",
    direccion: "Jujuy 800",
    nivel: "Precaución",
    comentario: "Charcos grandes en la esquina, hay que pasar despacio.",
    hora: "14:41",
    lat: -27.467152,
    lng: -58.827824,
  },
  {
    id: "R-105",
    direccion: "Mendoza 1200",
    nivel: "No se puede pasar",
    comentario:
      "El agua tapa la calle de cordón a cordón. Un auto quedó varado.",
    hora: "14:44",
    lat: -27.47101,
    lng: -58.835979,
  },
];
