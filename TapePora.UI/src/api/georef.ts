// Archivo para hablar con la API georef-ar (del gobierno argentino).
// Sirve para convertir una dirección escrita ("Junin 1200") en coordenadas (latitud y longitud).
// Es como un Service de C#: el mapa le pide "buscame esta dirección" y no sabe cómo se hace por dentro.

// Dirección base de la API: el endpoint /direcciones que probé en el navegador
const URL_GEOREF = "https://apis.datos.gob.ar/georef/api/direcciones";

// Lo que DEVUELVE mi función: solo los datos que me importan.
// Es como un DTO de salida en C#: en vez de pasar todo el JSON gigante, paso lo justo.
export interface ResultadoDireccion {
  nombre: string; // la dirección escrita prolija, ej: "JUNIN 1200, Capital, Corrientes"
  lat: number; // latitud
  lng: number; // longitud (la API la llama "lon", pero en el mapa uso "lng")
}

// La forma del JSON que me manda la API (solo la parte que uso).
// Le digo a TypeScript cómo viene para que me avise si escribo mal un nombre.
interface RespuestaGeoref {
  direcciones: {
    nomenclatura: string;
    ubicacion: { lat: number | null; lon: number | null }; // pueden venir null si no la encuentra exacta
  }[]; // los [] del final = es una LISTA de direcciones (como List<> en C#)
}

// Función que busca una dirección en Corrientes capital.
// async = la función tarda (espera la respuesta de internet), como un async Task en C#.
// Promise<ResultadoDireccion | null> = "te prometo devolver un resultado, o null si no la encontré"
export async function buscarDireccion(
  texto: string,
): Promise<ResultadoDireccion | null> {
  // Armo los parámetros de la URL (?direccion=...&provincia=...).
  // URLSearchParams se encarga de los espacios y tildes por mí (ej: "Junín 1200" → "Jun%C3%ADn+1200")
  const parametros = new URLSearchParams({
    direccion: texto, // lo que escribió el usuario
    provincia: "corrientes", // busco solo en la provincia de Corrientes
    departamento: "capital", // y solo en la ciudad
    max: "1", // quiero un solo resultado, el mejor
  });

  // fetch = hago el GET a la API (como HttpClient.GetAsync en C#).
  // await = espero a que llegue la respuesta antes de seguir
  const respuesta = await fetch(`${URL_GEOREF}?${parametros}`);

  // Si la API respondió con error (ej: 400 o 500), corto y aviso
  if (!respuesta.ok) {
    throw new Error(`Error al buscar la dirección: ${respuesta.status}`);
  }

  // Convierto la respuesta de texto a objeto (como deserializar un JSON en C#)
  const datos: RespuestaGeoref = await respuesta.json();

  // Agarro la primera dirección de la lista. Si la lista vino vacía, primera queda undefined
  const primera = datos.direcciones[0];

  // Si no encontró nada, o la encontró pero sin coordenadas, devuelvo null
  if (
    !primera ||
    primera.ubicacion.lat === null ||
    primera.ubicacion.lon === null
  ) {
    return null;
  }

  // Si la encontró, devuelvo solo lo que me importa (mi "DTO")
  return {
    nombre: primera.nomenclatura,
    lat: primera.ubicacion.lat,
    lng: primera.ubicacion.lon, // acá paso de "lon" (como lo llama la API) a "lng" (como lo uso yo)
  };
}
