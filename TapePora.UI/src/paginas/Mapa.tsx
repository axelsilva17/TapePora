// MapContainer = el mapa en sí. Equivale a L.map('mapa') del resumen de Axel.
// TileLayer = la capa de "teselas" (las imágenes que forman el mapa). Equivale a L.tileLayer(...).
// CircleMarker = un círculo de color en una coordenada (lo uso como "punto del semáforo").
// Popup = la ventanita de texto que aparece al hacer clic. Equivale a .bindPopup('texto').
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";

// NUEVO: useState = sirve para que un componente "recuerde" un dato (como un campo de una clase en C#)
import { useState } from "react";

// Tipo de TypeScript que representa una coordenada: [latitud, longitud]
import type { LatLngExpression } from "leaflet";

//  traigo la lista de reportes de prueba que armé en datos/reportesMapa.ts
import { reportesMapaDemo } from "../datos/reportesMapa";
// traigo el tipo con los 3 niveles posibles, para armar el diccionario de colores
import type { NivelCallesDemo } from "../datos/demostracion";

// Traigo las clases CSS que hice en Mapa.module.css (estilos.pagina y estilos.mapa)
import estilos from "./Mapa.module.css";

// Centro aproximado de la ciudad de Corrientes: [latitud, longitud]
const CENTRO_CORRIENTES: LatLngExpression = [-27.4692, -58.8306];

// Nivel de zoom inicial: 1 es el mundo entero, 18 es nivel calle.
const ZOOM_INICIAL = 14;

// NUEVO: "diccionario" que le asigna un color a cada nivel (como un Dictionary<string, string> en C#).
// Record<NivelCallesDemo, string> obliga a que estén LOS 3 niveles: si falta uno, TypeScript marca error.
// Los colores verde y amarillo son los de la paleta del proyecto (tokens.css).
const COLOR_POR_NIVEL: Record<NivelCallesDemo, string> = {
  "Se puede pasar": "#087D46", // verde: la calle está bien
  Precaución: "#F9AA28", // amarillo: se puede pasar con cuidado
  "No se puede pasar": "#D93025", // rojo: calle intransitable
};

// Los 3 niveles en el orden en que quiero mostrarlos en la leyenda (de mejor a peor).
// Lo hago como lista porque un objeto no garantiza el orden de sus claves al recorrerlo.
const NIVELES: NivelCallesDemo[] = [
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

// componente que escucha los clics del mapa y dibuja un punto donde hice clic.
// Lo hago aparte porque useMapEvents solo funciona ADENTRO del <MapContainer>.
function EscucharClics() {
  // NUEVO: creo un "estado" para recordar el punto donde hice clic.
  // puntoElegido = el valor guardado (arranca en null porque todavía no hice clic)
  // setPuntoElegido = la función que uso para cambiarlo (como un set de una propiedad en C#)
  // <[number, number] | null> = puede ser un par [latitud, longitud] o null (como un tipo nullable en C#)
  const [puntoElegido, setPuntoElegido] = useState<[number, number] | null>(
    null,
  );

  // Le paso a useMapEvents los eventos que quiero escuchar.
  useMapEvents({
    // evento trae la info del clic: evento.latlng tiene la latitud y longitud del punto que toqué
    click(evento) {
      // NUEVO: en vez de mostrarlo en la consola, guardo el punto en el estado.
      // Al cambiar el estado, React vuelve a dibujar el componente solo.
      setPuntoElegido([evento.latlng.lat, evento.latlng.lng]);
    },
  });

  // Si todavía no hice ningún clic, no dibujo nada (return null = "no muestro nada")
  if (puntoElegido === null) {
    return null;
  }

  // Si ya hice clic, dibujo un círculo azul en ese punto
  return (
    <CircleMarker
      center={puntoElegido} // dónde va el círculo: el punto que guardé
      radius={8} // tamaño en píxeles
      pathOptions={{
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#1A73E8",
        fillOpacity: 1,
      }} // borde blanco y relleno azul
    >
      {/* Al tocar el círculo muestro las coordenadas.
          toFixed(5) = redondeo a 5 decimales para que se lea mejor */}
      <Popup>
        Elegiste este punto:
        <br />
        {puntoElegido[0].toFixed(5)}, {puntoElegido[1].toFixed(5)}
      </Popup>
    </CircleMarker>
  );
}

// Componente de la página del mapa (lo exporto para usarlo en App.tsx)
export function Mapa() {
  return (
    // <section> es el contenedor de la página; le aplico la clase .pagina
    <section className={estilos.pagina}>
      {/* Envuelvo el mapa en un div con position: relative, así la leyenda (que es absolute) se ubica encima del mapa */}
      <div className={estilos.contenedorMapa}>
        {/* Creo el mapa: dónde arranca (center), con cuánto zoom (zoom) y con qué altura (className). */}
        <MapContainer
          center={CENTRO_CORRIENTES}
          zoom={ZOOM_INICIAL}
          scrollWheelZoom
          className={estilos.mapa}
        >
          {/* Las teselas de OpenStreetMap, con su atribución obligatoria. */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Pongo el que escucha los clics ADENTRO del mapa, así useMapEvents puede encontrarlo */}
          <EscucharClics />

          {/*recorro la lista de reportes y por cada uno dibujo un círculo.
              .map() es como un foreach que además "devuelve" algo por cada elemento
              (parecido a .Select() de LINQ en C#): acá devuelve un <CircleMarker> por reporte. */}
          {reportesMapaDemo.map((reporte) => (
            <CircleMarker
              // key: identificador único que React necesita cuando dibuja listas.
              // Uso el id del reporte porque nunca se repite.
              key={reporte.id}
              // center: dónde va el círculo. Acá junto lat y lng en el orden que pide Leaflet: [latitud, longitud]
              center={[reporte.lat, reporte.lng]}
              // radius: tamaño del círculo en píxeles (no cambia al hacer zoom)
              radius={10}
              // pathOptions: el estilo del círculo
              pathOptions={{
                color: "#FFFFFF", // borde blanco, para que resalte sobre el mapa
                weight: 2, // grosor del borde en píxeles
                fillColor: COLOR_POR_NIVEL[reporte.nivel], // relleno: busco el color según el nivel del reporte
                fillOpacity: 0.9, // opacidad del relleno (1 = sólido, 0 = transparente)
              }}
            >
              {/* El popup va ADENTRO del círculo: así Leaflet sabe que se abre al hacer clic en ESE círculo. */}
              <Popup>
                {/* Uso etiquetas HTML comunes para armar el contenido de la ventanita */}
                <strong>
                  {reporte.id} · {reporte.direccion}
                </strong>
                <br />
                {/* El nivel, pintado con su mismo color para que se lea rápido */}
                <span
                  style={{
                    color: COLOR_POR_NIVEL[reporte.nivel],
                    fontWeight: 600,
                  }}
                >
                  {reporte.nivel}
                </span>
                {" · "}
                {reporte.hora}
                <br />
                {/* El comentario del vecino, en cursiva */}
                <em>"{reporte.comentario}"</em>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>

        {/* La leyenda la pongo FUERA del MapContainer (pero dentro del div) para que
            Leaflet no la tome como parte del mapa y no se mueva cuando lo arrastro. */}
        <div className={estilos.leyenda}>
          <p className={estilos.leyendaTitulo}>Estado de las calles</p>
          <ul className={estilos.leyendaLista}>
            {/* Recorro NIVELES (en orden de mejor a peor) y por cada uno dibujo una fila */}
            {NIVELES.map((nivel) => (
              <li key={nivel} className={estilos.leyendaItem}>
                {/* Al puntito le pongo el mismo color que a los círculos del mapa */}
                <span
                  className={estilos.punto}
                  style={{ backgroundColor: COLOR_POR_NIVEL[nivel] }}
                />
                {nivel}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
