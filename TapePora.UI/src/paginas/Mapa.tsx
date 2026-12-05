// MapContainer = el mapa en sí. Equivale a L.map('mapa') del resumen de Axel.
// TileLayer = la capa de "teselas" (las imágenes que forman el mapa). Equivale a L.tileLayer(...).
// CircleMarker = un círculo de color en una coordenada (lo uso como "punto del semáforo").
// Circle = área circular fija en metros (la uso para zonas cortadas oficiales).
// Popup = la ventanita de texto que aparece al hacer clic. Equivale a .bindPopup('texto').
import {
  Circle,
  CircleMarker,
  MapContainer,
  Polyline, // una línea de varios puntos (la uso para marcar la cuadra cortada). Equivale a L.polyline
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

//useState = sirve para que un componente "recuerde" un dato (como un campo de una clase en C#)
import { useEffect, useRef, useState } from "react";

import type {
  CircleMarker as CircleMarkerLeaflet,
  LatLngExpression,
} from "leaflet";

// Los 3 niveles posibles de clasificación, definidos aquí porque son etiquetas de la UI.
type NivelCalles = "Se puede pasar" | "Precaución" | "No se puede pasar";

// Traigo las clases CSS que hice en Mapa.module.css (estilos.pagina y estilos.mapa)
import estilos from "./Mapa.module.css";

// traigo la función que busca direcciones en la API georef-ar (y su tipo de resultado)
import { buscarDireccion, type ResultadoDireccion } from "../api/georef";

// traigo la función que pide los reportes REALES a nuestro backend (y el tipo Reporte)
import {
  obtenerSugerenciasZonaCortada,
  type ZonaCortadaSugerida,
} from "../api/copiloto";
import { obtenerReportes, type Reporte } from "../api/reportes";
// useSearchParams = lee los parámetros de la URL (ej: /?reporte=abc123 → "abc123")
import { useSearchParams } from "react-router-dom";
import { obtenerCuadra, obtenerPuntosMapaPublico, type Cuadra, type PuntoMapaPublico } from "../api/mapa";
import {
  crearZonaCortada,
  obtenerZonasVigentes,
  type ZonaCortadaPublica,
} from "../api/zonas";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";

// Centro aproximado de la ciudad de Corrientes: [latitud, longitud]
const CENTRO_CORRIENTES: LatLngExpression = [-27.4692, -58.8306];

// Nivel de zoom inicial: 1 es el mundo entero, 18 es nivel calle.
const ZOOM_INICIAL = 14;

// NUEVO: "diccionario" que le asigna un color a cada nivel (como un Dictionary<string, string> en C#).
// Record<NivelCalles, string> obliga a que estén LOS 3 niveles: si falta uno, TypeScript marca error.
// Los colores verde y amarillo son los de la paleta del proyecto (tokens.css).
const COLOR_POR_NIVEL: Record<NivelCalles, string> = {
  "Se puede pasar": "#087D46", // verde: la calle está bien
  Precaución: "#F9AA28", // amarillo: se puede pasar con cuidado
  "No se puede pasar": "#D93025", // rojo: calle intransitable
};

// Los 3 niveles en el orden en que quiero mostrarlos en la leyenda (de mejor a peor).
// Lo hago como lista porque un objeto no garantiza el orden de sus claves al recorrerlo.
const NIVELES: NivelCalles[] = [
  "Se puede pasar",
  "Precaución",
  "No se puede pasar",
];

const COLOR_ZONA_CORTADA = "#7B1FA2";
const COLOR_SUGERENCIA_ZONA = "#0E7C86";

// "diccionario" que traduce el nivel que manda el BACKEND (ej: "SePuedePasar")
// al texto que muestro en pantalla y al color del punto.
// Record<string, ...> = como un Dictionary<string, (string texto, string color)> en C#
const NIVEL_DEL_BACKEND: Record<string, { texto: string; color: string }> = {
  SePuedePasar: {
    texto: "Se puede pasar",
    color: COLOR_POR_NIVEL["Se puede pasar"],
  },
  Precaucion: { texto: "Precaución", color: COLOR_POR_NIVEL["Precaución"] },
  NoSePuedePasar: {
    texto: "No se puede pasar",
    color: COLOR_POR_NIVEL["No se puede pasar"],
  },
  // nivel nuevo: el reporte todavía no lo clasificó la IA → lo pinto gris
  SinClasificar: { texto: "Sin clasificar", color: "#9AA0A6" },
};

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
      // en vez de mostrarlo en la consola, guardo el punto en el estado.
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

// componente que mueve el mapa hasta la dirección que encontró el buscador y le pone un punto.
// Igual que EscucharClics, va ADENTRO del <MapContainer>, porque useMap solo funciona ahí.
// { resultado } = la "prop" que recibo, como un parámetro de un método en C#.
// Después de los ":" le digo a TypeScript de qué tipo es: un ResultadoDireccion o null
function MoverAlResultado({
  resultado,
}: {
  resultado: ResultadoDireccion | null;
}) {
  // useMap = me da el mapa para poder moverlo (como la variable "mapa" del resumen de Axel)
  const mapa = useMap();

  // useEffect = "cada vez que cambie resultado, ejecutá esto".
  // La lista del final [resultado, mapa] dice QUÉ datos vigilo: si cambian, se vuelve a ejecutar
  useEffect(() => {
    // Si no hay resultado (todavía no busqué o no encontró nada), no muevo nada
    if (resultado === null) {
      return;
    }

    // flyTo = el mapa "vuela" con animación hasta ese punto.
    // 17 = zoom bien cerca, para que se vea la calle
    mapa.flyTo([resultado.lat, resultado.lng], 17);
  }, [resultado, mapa]);

  // Si no hay resultado, no dibujo nada
  if (resultado === null) {
    return null;
  }

  // Si hay resultado, dibujo un punto azul en la dirección encontrada.
  // Azul y no violeta: el violeta quedó reservado para las zonas cortadas.
  return (
    <CircleMarker
      center={[resultado.lat, resultado.lng]} // dónde va: las coordenadas que me dio la API
      radius={10}
      pathOptions={{
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#1A73E8",
        fillOpacity: 1,
      }} // borde blanco y relleno azul
    >
      {/* Al tocar el punto muestro el nombre prolijo de la dirección */}
      <Popup>{resultado.nombre}</Popup>
    </CircleMarker>
  );
}

// componente que vuela hasta el reporte que eligió el operador con "Ver en mapa".
// Igual que MoverAlResultado: va ADENTRO del <MapContainer> porque usa useMap.
// reporte = el reporte a mostrar, o null si no vino ninguno por la URL
// marcador = la "manija" (ref) del punto elegido, para poder abrirle el popup
function EnfocarReporte({
  reporte,
  marcador,
}: {
  reporte: Reporte | null;
  marcador: { current: CircleMarkerLeaflet | null };
}) {
  const mapa = useMap();

  // cada vez que cambia el reporte elegido (por ejemplo, cuando terminan de cargar los reportes),
  // vuelo hasta él con zoom 17, bien cerca para que se vea la calle
  useEffect(() => {
    // si no hay reporte, o no tiene coordenadas, no hay adónde volar
    if (reporte === null || reporte.lat === null || reporte.lng === null) {
      return;
    }

    mapa.flyTo([reporte.lat, reporte.lng], 17);

    // cuando el mapa TERMINA de volar ("moveend"), le abro el popup al punto elegido.
    // once = escucho el evento UNA sola vez (si no, se abriría cada vez que muevo el mapa).
    // ?. = si la manija todavía está vacía (null), no hago nada en vez de romperse
    mapa.once("moveend", () => marcador.current?.openPopup());
  }, [reporte, mapa]);

  // no dibuja nada, solo mueve el mapa
  return null;
}

// Una zona cortada en el mapa. Primero se dibuja el círculo de siempre y le pido al backend
// la CUADRA de la calle (OpenStreetMap). Cuando llega, cambio el círculo por una línea gruesa
// sobre la calle: así el conductor (invitado) ve qué cuadra está cortada y puede desviarse.
// Si no encuentra la cuadra (o OpenStreetMap no responde), queda el círculo.
function ZonaCortadaEnMapa({ zona }: { zona: ZonaCortadaPublica }) {
  // la cuadra que devolvió el backend (null = todavía no llegó o no la encontró)
  const [cuadra, setCuadra] = useState<Cuadra | null>(null);

  // pido la cuadra cuando aparece la zona (o si cambian sus coordenadas)
  useEffect(() => {
    // "activo" evita guardar la respuesta si la zona ya se sacó del mapa mientras esperaba
    let activo = true;

    obtenerCuadra(zona.lat, zona.lng)
      .then((encontrada) => {
        // solo la uso si tiene al menos 2 puntos (una línea necesita 2)
        if (activo && encontrada.puntos.length >= 2) setCuadra(encontrada);
      })
      // 404 o error: no hago nada, queda el círculo
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, [zona.lat, zona.lng]);

  // el contenido de la ventanita es el mismo para la línea y para el círculo
  const ventanita = (
    <Popup>
      <strong>Zona cortada</strong>
      <br />
      {/* si conozco la calle por OpenStreetMap la muestro, si no, la dirección cargada */}
      {cuadra?.calle ?? zona.direccion?.trim() ?? "Sin dirección"}
      <br />
      {zona.descripcion}
    </Popup>
  );

  // ya llegó la cuadra: dibujo una línea gruesa sobre la calle (L.polyline del resumen de Axel)
  if (cuadra) {
    return (
      <Polyline
        positions={cuadra.puntos}
        pathOptions={{
          color: COLOR_ZONA_CORTADA,
          weight: 12, // bien gruesa para que tape la calle y se note desde lejos
          opacity: 0.85,
          lineCap: "butt", // puntas rectas: la línea termina justo en la esquina
        }}
      >
        {ventanita}
      </Polyline>
    );
  }

  // mientras tanto (o si no hay cuadra), el círculo de siempre
  return (
    <Circle
      center={[zona.lat, zona.lng]}
      radius={90}
      pathOptions={{
        color: COLOR_ZONA_CORTADA,
        fillColor: COLOR_ZONA_CORTADA,
        // Más presencia que antes: al 18% se veía grisácea sobre el mapa.
        fillOpacity: 0.3,
        weight: 2,
      }}
    >
      {ventanita}
    </Circle>
  );
}

// Componente de la página del mapa (lo exporto para usarlo en App.tsx)
// `publico` = el mapa sin sesión que ve el invitado. Ahí no se muestran reportes:
// solo las zonas cortadas (moradas) y el semáforo de calles, sin foto, comentario,
// dirección ni autor.
export function Mapa({ publico = false }: { publico?: boolean }) {
  const { usuario } = useAutenticacion();
  const esCoe =
    usuario?.rol === "OperadorCoe" || usuario?.rol === "Administrador";

  // leo los parámetros de la URL (lo que va después del "?"), como un [FromQuery] de C#.
  // Si vengo de "Ver en mapa", la URL es /?reporte=<id> y acá me queda ese id; si no, queda null
  const [parametros] = useSearchParams();
  const idReporteElegido = parametros.get("reporte");

  //  lo que el usuario va escribiendo en la caja de búsqueda (arranca vacío)
  const [textoBusqueda, setTextoBusqueda] = useState("");
  //  la dirección que encontró la API (null = todavía no busqué o no encontró nada)
  const [resultado, setResultado] = useState<ResultadoDireccion | null>(null);
  //  mensaje para avisarle algo al usuario (ej: "No encontré esa dirección"). "" = sin mensaje
  const [mensaje, setMensaje] = useState("");

  // los reportes REALES que vienen del backend (arranca vacía hasta que lleguen)
  // Reporte[] = una lista de reportes, como List<ReporteDto> en C#
  const [reportes, setReportes] = useState<Reporte[]>([]);
  // puntos del mapa público: solo lat/lng/nivel, sin nada del reporte
  const [puntosPublicos, setPuntosPublicos] = useState<PuntoMapaPublico[]>([]);
  // si el endpoint público falla, el invitado vería un mapa vacío sin explicación
  const [errorPublico, setErrorPublico] = useState(false);
  const [zonas, setZonas] = useState<ZonaCortadaPublica[]>([]);
  const [sugerenciasZona, setSugerenciasZona] = useState<ZonaCortadaSugerida[]>(
    [],
  );

  // busco en la lista el reporte que vino por la URL (como .FirstOrDefault() de LINQ).
  // Si no vino ninguno o todavía no cargaron los reportes, queda null
  const reporteElegido =
    reportes.find((reporte) => reporte.id === idReporteElegido) ?? null;

  // "manija" para agarrar el punto del reporte elegido en el mapa y poder abrirle el popup.
  // useRef = guarda algo SIN volver a dibujar la pantalla (a diferencia de useState).
  // Arranca en null porque el punto todavía no está dibujado
  const marcadorElegido = useRef<CircleMarkerLeaflet | null>(null);

  // useEffect con [] al final = "ejecutá esto UNA sola vez, cuando se abre el mapa" (como un Load)
  useEffect(() => {
    // El invitado no puede pedir /api/reportes (ese endpoint pide sesión): usa el
    // público, que devuelve únicamente lat, lng y nivel.
    if (publico) {
      obtenerPuntosMapaPublico()
        .then((lista) => {
          setErrorPublico(false);
          setPuntosPublicos(lista);
        })
        .catch(() => {
          setErrorPublico(true);
          setPuntosPublicos([]);
        });
      return;
    }

    // pido los reportes al backend (GET /api/reportes)
    obtenerReportes()
      // .then = "cuando lleguen..." → los guardo en el estado y React dibuja los puntos
      .then((lista) => setReportes(lista))
      // .catch = "si falla..." → dejo la lista vacía, el mapa igual se ve
      .catch(() => setReportes([]));
  }, [publico]);

  useEffect(() => {
    obtenerZonasVigentes()
      .then((lista) => setZonas(lista))
      .catch(() => setZonas([]));
  }, []);

  useEffect(() => {
    if (!esCoe) {
      setSugerenciasZona([]);
      return;
    }

    obtenerSugerenciasZonaCortada()
      .then(setSugerenciasZona)
      .catch(() => setSugerenciasZona([]));
  }, [esCoe]);

  //  función que se ejecuta cuando aprieto "Buscar".
  // async porque adentro espero (await) la respuesta de la API, como un async Task en C#
  async function buscar() {
    // Si la caja está vacía (o solo tiene espacios), aviso y no llamo a la API
    // trim() = saca los espacios del principio y del final (como Trim() en C#)
    if (textoBusqueda.trim() === "") {
      setMensaje("Escribí una dirección para buscar.");
      return;
    }

    // Mientras espero la respuesta, muestro que estoy buscando
    setMensaje("Buscando...");

    // try/catch igual que en C#: si se corta internet o la API falla, no se rompe la página
    try {
      // Llamo a mi función de georef.ts y espero el resultado
      const encontrada = await buscarDireccion(textoBusqueda);

      if (encontrada === null) {
        // La API respondió bien, pero no encontró esa dirección
        setResultado(null);
        setMensaje("No encontré esa dirección en Corrientes capital");
      } else {
        // La encontró: la guardo y borro el mensaje
        setResultado(encontrada);
        setMensaje("");
      }
    } catch {
      // Hubo un error de conexión o de la API
      setMensaje(
        "No pude conectarme con el buscador de direcciones. Probá de nuevo.",
      );
    }
  }

  // Qué puntos se dibujan:
  // - COE: los reportes con su ficha (foto, dirección, hora, comentario).
  // - Invitado: solo el semáforo. Nada del reporte, porque el endpoint público
  //   devuelve únicamente lat, lng y nivel.
  const puntosDelMapa = publico
    ? puntosPublicos.map((punto, indice) => {
        const nivel =
          NIVEL_DEL_BACKEND[punto.nivel] ?? NIVEL_DEL_BACKEND.SinClasificar;

        return (
          <CircleMarker
            key={`publico-${indice}-${punto.lat}-${punto.lng}`}
            center={[punto.lat, punto.lng]}
            radius={8}
            pathOptions={{
              color: "#FFFFFF",
              weight: 2,
              fillColor: nivel.color,
              fillOpacity: 0.9,
            }}
          >
            {/* Solo el estado de la calle: el invitado no ve el reporte. */}
            <Popup>{nivel.texto}</Popup>
          </CircleMarker>
        );
      })
    : reportes
        // .filter = me quedo solo con los que tienen coordenadas (como .Where() de LINQ).
        // Con la base nueva siempre tienen, pero así no se rompe si alguno viene sin lat/lng
        .filter((reporte) => reporte.lat !== null && reporte.lng !== null)
        .map((reporte) => {
          // busco el texto y el color de su nivel en mi diccionario.
          // ?? = si el backend manda un nivel que no conozco, lo trato como "Sin clasificar"
          const nivel =
            NIVEL_DEL_BACKEND[reporte.nivel] ?? NIVEL_DEL_BACKEND.SinClasificar;

          return (
            <CircleMarker
              // key: identificador único que React necesita cuando dibuja listas (el Guid del reporte)
              key={reporte.id}
              // el "!" le dice a TypeScript "tranquilo, no es null" (ya lo filtré arriba)
              center={[reporte.lat!, reporte.lng!]}
              // si es el reporte elegido con "Ver en mapa", le pongo la "manija" (ref) para abrir su popup;
              // a los demás no (undefined = sin ref)
              ref={
                reporte.id === idReporteElegido ? marcadorElegido : undefined
              }
              // el elegido se dibuja más grande para que se note entre los demás
              radius={reporte.id === idReporteElegido ? 16 : 10}
              pathOptions={{
                color: "#FFFFFF", // borde blanco, para que resalte sobre el mapa
                weight: 2,
                fillColor: nivel.color, // el color según el nivel del reporte
                fillOpacity: 0.9,
              }}
            >
              {/* la ventanita al hacer clic en el punto */}
              <Popup>
                {/* la foto del reporte, solo si viene en el dato guardado.
                    alt = texto que se lee si la imagen no carga (y para lectores de pantalla) */}
                {reporte.fotoUrl && (
                  <img
                    src={reporte.fotoUrl}
                    alt="Foto del reporte"
                    className={estilos.fotoPopup}
                  />
                )}
                {/* la dirección, o "Sin dirección" si el vecino solo marcó el punto */}
                <strong>{reporte.direccion ?? "Sin dirección"}</strong>
                <br />
                {/* el nivel, pintado con su mismo color */}
                <span style={{ color: nivel.color, fontWeight: 600 }}>
                  {nivel.texto}
                </span>
                {" · "}
                {/* la hora: convierto el texto de la fecha a Date y muestro solo hora:minutos */}
                {new Date(reporte.createdAt).toLocaleTimeString("es-AR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {/* el comentario solo si escribió algo (si está vacío no muestro nada) */}
                {reporte.descripcion && (
                  <>
                    <br />
                    <em>"{reporte.descripcion}"</em>
                  </>
                )}
              </Popup>
            </CircleMarker>
          );
        });

  return (
    // <section> es el contenedor de la página; le aplico la clase .pagina
    <section className={estilos.pagina}>
      {/* Buscador de direcciones arriba del mapa.
          Uso un <form> para que también se pueda buscar apretando Enter, no solo con el botón */}
      <form
        className={estilos.buscador}
        onSubmit={(evento) => {
          // preventDefault = evito que el form recargue la página (es lo que hace un form por defecto)
          evento.preventDefault();
          // en vez de recargar, llamo a mi función buscar()
          buscar();
        }}
      >
        {/* Caja de texto "controlada": su valor siempre es el del estado textoBusqueda */}
        <input
          className={estilos.cajaBusqueda}
          type="text"
          placeholder="Buscar dirección"
          value={textoBusqueda} // lo que se muestra = lo que tengo guardado en el estado
          // onChange = cada vez que escribo una letra, guardo el texto nuevo en el estado
          onChange={(evento) => setTextoBusqueda(evento.target.value)}
        />
        {/* type="submit" = al hacer clic, dispara el onSubmit del form */}
        <button className={estilos.botonBuscar} type="submit">
          Buscar
        </button>
      </form>

      {/* Si hay mensaje lo muestro; si está vacío no muestro nada.
          condición && <algo> = "si la condición se cumple, dibujo <algo>" */}
      {mensaje && <p className={estilos.mensajeBusqueda}>{mensaje}</p>}

      {/* Si el mapa público no pudo cargar el semáforo, lo digo: un mapa vacío
          sin explicación parece un mapa sin cortes. */}
      {publico && errorPublico ? (
        <p className={estilos.mensajeBusqueda}>
          No pudimos cargar el estado de las calles. Probá de nuevo en un rato.
        </p>
      ) : null}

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

          {/* Le paso el resultado de la búsqueda como prop, así mueve el mapa y pone el punto violeta */}
          <MoverAlResultado resultado={resultado} />

          {/* si vengo de "Ver en mapa", vuelo hasta ese reporte */}
          <EnfocarReporte reporte={reporteElegido} marcador={marcadorElegido} />

          {/* cada zona cortada se dibuja como su cuadra (o como círculo si no se encuentra la calle) */}
          {zonas.map((zona) => (
            <ZonaCortadaEnMapa key={zona.id} zona={zona} />
          ))}

          {esCoe
            ? sugerenciasZona.map((sugerencia, indice) => (
                <Circle
                  key={`sugerencia-${sugerencia.reporteIds.join("-")}-${indice}`}
                  center={[sugerencia.lat, sugerencia.lng]}
                  radius={90}
                  pathOptions={{
                    color: COLOR_SUGERENCIA_ZONA,
                    fillColor: COLOR_SUGERENCIA_ZONA,
                    fillOpacity: 0.06,
                    weight: 1,
                    dashArray: "4 4",
                  }}
                >
                  <Popup>
                    <strong>¿Crear zona cortada?</strong>
                    <br />
                    {sugerencia.mensaje}
                    <br />
                    <button
                      type="button"
                      onClick={async () => {
                        await crearZonaCortada({
                          descripcion: sugerencia.descripcion,
                          direccion: sugerencia.direccion,
                          lat: sugerencia.lat,
                          lng: sugerencia.lng,
                          reporteId: sugerencia.reporteIds[0] ?? null,
                        });
                        setSugerenciasZona((actual) =>
                          actual.filter((x) => x !== sugerencia),
                        );
                        obtenerZonasVigentes()
                          .then(setZonas)
                          .catch(() => undefined);
                      }}
                    >
                      Aceptar
                    </button>
                  </Popup>
                </Circle>
              ))
            : null}

          {/* Invitado: semáforo sin ficha. COE: reporte completo. Se arma arriba. */}
          {puntosDelMapa}
        </MapContainer>

        {/* La leyenda la pongo FUERA del MapContainer (pero dentro del div) para que
            Leaflet no la tome como parte del mapa y no se mueva cuando lo arrastro. */}
        <div className={estilos.leyenda}>
          <p className={estilos.leyendaTitulo}>Referencias</p>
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
            <li className={estilos.leyendaItem}>
              <span
                className={estilos.punto}
                style={{ backgroundColor: COLOR_ZONA_CORTADA }}
              />
              Zona cortada
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
