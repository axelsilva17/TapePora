// mapContainer = el mapa en sí
// tileLayer = la capa de "teselas" (las imágenes cuadradas que forman el mapa)
import { MapContainer, TileLayer } from "react-leaflet";
// tipo de typeScript que representa una coordenada: [latitud, longitud]
import type { LatLngExpression } from "leaflet";

// traigo las clases CSS que hice en Mapa.module.css (estilos.pagina y estilos.mapa)
import estilos from "./Mapa.module.css";

// centro aproximado de la ciudad de Corrientes: [latitud, longitud]
// las dos son negativas porque Argentina está al sur del ecuador y al oeste de Greenwich.
const CENTRO_CORRIENTES: LatLngExpression = [-27.4692, -58.8306];

// Nivel de zoom inicial: 1 es el mundo entero, 18 es nivel calle. Con 14 se ve bien la ciudad.
const ZOOM_INICIAL = 14;

// Componente de la página del mapa (lo exporto para usarlo en App.tsx)
export function Mapa() {
  return (
    // <section> es el contenedor de la página; le aplico la clase .pagina
    <section className={estilos.pagina}>
      {/* Creo el mapa: dónde arranca (center) y con cuánto zoom (zoom).
          Es lo mismo que .setView([lat, lng], zoom) del resumen.
          scrollWheelZoom permite acercar y alejar con la ruedita del mouse.
          className={estilos.mapa} le da la altura; sin eso no se ve. */}
      <MapContainer
        center={CENTRO_CORRIENTES}
        zoom={ZOOM_INICIAL}
        scrollWheelZoom
        className={estilos.mapa}
      >
        {/* Las teselas de OpenStreetMap: el "dibujo" de calles que se ve.
            {z} = zoom, {x} e {y} = qué cuadradito pedir. Leaflet completa esos valores solo.
            attribution: el crédito a OpenStreetMap, que es OBLIGATORIO por su licencia.
            Aparece abajo a la derecha del mapa. */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
      </MapContainer>
    </section>
  );
}
