import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Send, MapPin, Camera, X } from "lucide-react";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { Boton, BannerInfo } from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";
import { useCargaSimulada } from "../hooks/useCargaSimulada";
import estilos from "./NuevoReporte.module.css";

// traigo la función que guarda el reporte en NUESTRO backend (api/reportes.ts)
import { crearReporte, subirFoto } from "../api/reportes";

// traigo lo de react-leaflet para poner un mapa chico donde el vecino marca el lugar del reporte.
// Es lo mismo que usé en Mapa.tsx: MapContainer (el mapa), TileLayer (las imágenes de OpenStreetMap),
// CircleMarker (el punto) y useMapEvents (para escuchar el clic)
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

const TIEMPO_CARGA = 400;

// Centro de Corrientes: es donde arranca el mapa chico si todavía no hay punto elegido
const CENTRO_CORRIENTES: [number, number] = [-27.4692, -58.8306];

// componente que escucha el clic en el mapa chico y le AVISA a la página dónde tocó el vecino.
// alElegir = una función que me pasa la página (como un Action<double, double> en C#).
// (lat: number, lng: number) => void = "función que recibe dos números y no devuelve nada"
function ElegirPunto({
  alElegir,
}: {
  alElegir: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    // cuando el vecino toca el mapa...
    click(evento) {
      // ...llamo a la función que me pasaron, con la latitud y longitud del toque
      alElegir(evento.latlng.lat, evento.latlng.lng);
    },
  });

  // no dibuja nada, solo escucha (el punto lo dibuja la página)
  return null;
}

// componente que mueve el mapa chico hasta el punto elegido.
// Lo necesito para el GPS: si la ubicación queda fuera de lo que se ve, el mapa "va" hasta ahí.
// Es igual a MoverAlResultado de Mapa.tsx: va ADENTRO del <MapContainer> porque usa useMap
function CentrarEnPunto({ punto }: { punto: [number, number] | null }) {
  // agarro el mapa para poder moverlo
  const mapa = useMap();

  // cada vez que cambia el punto, muevo el mapa hasta ahí
  useEffect(() => {
    // si todavía no hay punto, no hago nada
    if (punto === null) {
      return;
    }

    // flyTo = vuela con animación. Uso el zoom que ya tiene el mapa (getZoom),
    // pero como mínimo 16 para que se vea bien la calle
    mapa.flyTo(punto, Math.max(mapa.getZoom(), 16));
  }, [punto, mapa]);

  // no dibuja nada, solo mueve el mapa
  return null;
}

export function NuevoReporte() {
  const { usuario } = useAutenticacion();
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(false);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  // el archivo de la foto que eligió el vecino (photoSrc es solo la vista previa para mostrarla).
  // File = un archivo del navegador; null = todavía no eligió ninguna
  const [archivoFoto, setArchivoFoto] = useState<File | null>(null);
  const [ubicacion, setUbicacion] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);
  // mensaje de error al enviar ("" = sin error)
  const [errorEnvio, setErrorEnvio] = useState("");
  // el punto que eligió el vecino en el mapa: [latitud, longitud], o null si todavía no tocó nada.
  // Lo necesito acá (en la página) porque después lo mando al backend junto con la foto y el comentario
  const [punto, setPunto] = useState<[number, number] | null>(null);

  // función que le paso a ElegirPunto: se ejecuta cuando el vecino toca el mapa
  const elegirPunto = (lat: number, lng: number) => {
    // guardo el punto (así se dibuja el pin y lo tengo para enviar)
    setPunto([lat, lng]);
    // Sugiero coordenadas como ayuda; el vecino puede editarlas por una dirección.
    setUbicacion((actual) => {
      const texto = actual.trim();
      if (!texto || /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(texto) || texto.startsWith("Buscando") || texto.startsWith("No pude") || texto.startsWith("Tu navegador")) {
        return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      }
      return actual;
    });
  };
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cargandoPagina = useCargaSimulada(TIEMPO_CARGA);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoSrc(url);
      // además de la vista previa, guardo el ARCHIVO para poder subirlo al enviar
      setArchivoFoto(file);
    }
  };

  // "Usar GPS": le pido al navegador la ubicación real del celular o la compu.
  const handleUsarGps = () => {
    // si el navegador no tiene GPS (muy raro), aviso y corto
    if (!navigator.geolocation) {
      setUbicacion("Tu navegador no permite usar la ubicación. Tocá el mapa.");
      return;
    }

    // mientras espero, aviso que estoy buscando
    setUbicacion("Buscando tu ubicación...");

    // getCurrentPosition recibe DOS funciones:
    navigator.geolocation.getCurrentPosition(
      // 1) si sale bien: posicion.coords tiene la latitud y longitud.
      //    Reuso elegirPunto, así es lo mismo que si el vecino hubiera tocado el mapa
      (posicion) => {
        elegirPunto(posicion.coords.latitude, posicion.coords.longitude);
      },
      // 2) si sale mal (no dio permiso o no encontró señal): le pido que toque el mapa
      () => {
        setUbicacion(
          "No pude obtener tu ubicación. Tocá el mapa para marcar el lugar.",
        );
      },
    );
  };

  // "Enviar reporte": manda el reporte al backend.
  // async porque espero (await) la respuesta del servidor, como un async Task en C#
  const handleEnviar = async () => {
    // sin punto no puedo guardar: el backend necesita la latitud y longitud
    if (punto === null) {
      setErrorEnvio("Marcá el lugar en el mapa o usá el GPS antes de enviar.");
      return;
    }

    // limpio el error anterior (si había) y muestro "Cargando..."
    setErrorEnvio("");
    setCargando(true);

    // try/catch igual que en C#: si el servidor falla, no se rompe la página
    try {
      // 1) si el vecino eligió una foto, primero la subo y me quedo con su dirección ("/fotos/abc.jpg").
      //    Si no eligió ninguna, fotoUrl queda en null (la foto es opcional)
      let fotoUrl: string | null = null;
      if (archivoFoto !== null) {
        fotoUrl = await subirFoto(archivoFoto);
      }

      const direccionRaw = ubicacion.trim();
      const esMensajeEstado =
        !direccionRaw ||
        direccionRaw.startsWith("Buscando") ||
        direccionRaw.startsWith("No pude") ||
        direccionRaw.startsWith("Tu navegador") ||
        /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(direccionRaw);
      const direccion = esMensajeEstado ? null : direccionRaw;
      // 2) después creo el reporte, con la dirección escrita si el vecino la indicó
      await crearReporte({
        descripcion: comentario, // el comentario del vecino (puede ir vacío)
        fotoUrl: fotoUrl, // la dirección de la foto que subí recién (o null si no hay foto)
        lat: punto[0], // punto[0] = latitud
        lng: punto[1], // punto[1] = longitud
        direccion,
      });

      // si llegué acá, se guardó bien: muestro la pantalla de "Reporte enviado"
      setEnviado(true);
    } catch {
      // el servidor respondió con error o no hay conexión
      setErrorEnvio("No se pudo enviar el reporte. Probá de nuevo en un rato.");
    } finally {
      // finally = se ejecuta SIEMPRE, haya salido bien o mal (igual que en C#).
      // Saco el "Cargando..." en los dos casos
      setCargando(false);
    }
  };

  const handleNuevoReporte = () => {
    setEnviado(false);
    setPhotoSrc(null);
    setArchivoFoto(null); // también borro el archivo de la foto anterior
    setUbicacion("");
    setComentario("");
  };

  if (cargando) {
    return (
      <div className={estilos.columna}>
        <EncabezadoPagina
          titulo="Nuevo reporte"
          descripcion="Crea un reporte nuevo con foto, ubicación y comentario"
        />
        <p style={{ color: "var(--color-texto-secundario)" }}>Cargando...</p>
      </div>
    );
  }

  if (enviado) {
    return (
      <div className={estilos.columna}>
        <div className={estilos.successState}>
          <div className={estilos.successIcon}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              width="32"
              height="32"
            >
              <polyline points="20 6 9 17 4 10"></polyline>
            </svg>
          </div>
          <h1 className={estilos.successTitle}>Reporte enviado</h1>
          <p className={estilos.successText}>
            Estamos clasificándolo con IA. Recibirás la clasificación en unos
            minutos.
          </p>
          <div className={estilos.btnGroup}>
            <Boton icono={<Send size={14} />} onClick={handleNuevoReporte}>
              Nuevo reporte
            </Boton>
            <Boton variante="secundario" to="/mi-perfil">
              Ver mi perfil
            </Boton>
          </div>
        </div>
        <BannerInfo titulo="Información orientativa, no de emergencia">
          La información es reportada por vecinos y clasificada por una
          inteligencia artificial que puede equivocarse. TapePorãApp no
          reemplaza a Defensa Civil ni a los servicios de emergencia.
        </BannerInfo>
      </div>
    );
  }

  return (
    <div className={estilos.columna}>
      <EncabezadoPagina
        titulo="Nuevo reporte"
        descripcion="Crea un reporte nuevo con foto, ubicación y comentario"
      />

      <div className={estilos.card}>
        {/* Alert */}
        <div className={estilos.alert}>
          <p className={estilos.alertText}>
            <strong>No te pongas en riesgo para sacar la foto.</strong> Tu
            seguridad es lo primero.
          </p>
        </div>

        {/* Photo Area */}
        <div className={estilos.photoArea}>
          <label htmlFor="foto" className={estilos.fieldLabel}>
            Foto del reporte
          </label>
          <div
            className={`${estilos.photoPreview} ${photoSrc ? estilos.photoPreviewHasImage : ""}`}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) =>
              e.key === "Enter" && fileInputRef.current?.click()
            }
          >
            {photoSrc ? (
              <img
                src={photoSrc}
                alt="Vista previa de la foto"
                className={estilos.previewImg}
              />
            ) : (
              <>
                <Camera className={estilos.photoIcon} size={32} />
                <span className={estilos.placeholder}>
                  Haz clic o toca para sacar / elegir foto
                </span>
              </>
            )}
          </div>
          <input
            type="file"
            ref={fileInputRef}
            id="foto"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoChange}
            style={{ display: "none" }}
          />
          <small className={estilos.smallText}>
            Se comprime automáticamente para enviarse rápido
          </small>
        </div>

        {/* GPS Location */}
        <div className={estilos.gpsRow}>
          <div className={estilos.field} style={{ flex: "0 0 auto" }}>
            <Boton
              variante="secundario"
              icono={<MapPin size={14} />}
              onClick={handleUsarGps}
            >
              Usar GPS
            </Boton>
          </div>
          <div className={estilos.field} style={{ flex: 1 }}>
            <label htmlFor="ubicacion" className={estilos.fieldLabel}>
              Dirección o referencia
            </label>
            <input
              type="text"
              id="ubicacion"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              placeholder="Escribí la dirección o usá el mapa/GPS"
              className={estilos.inputReadOnly}
            />
            <small className={estilos.smallText}>
              Podés editarla manualmente. Si la dejás vacía, se mostrarán las coordenadas.
            </small>
          </div>
        </div>

        {/* Mapa chico de verdad (antes acá había un cartel "Mapa ilustrativo").
            El vecino toca el mapa para marcar dónde está la calle inundada */}
        <div className={estilos.field}>
          <span className={estilos.fieldLabel}>
            Tocá el mapa para marcar el lugar
          </span>
          <MapContainer
            // si ya hay punto, el mapa arranca ahí; si no, en el centro de Corrientes
            center={punto ?? CENTRO_CORRIENTES}
            zoom={14}
            className={estilos.mapaChico}
          >
            {/* las imágenes de OpenStreetMap, con su atribución obligatoria */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* le paso MI función elegirPunto: así me avisa dónde tocó el vecino */}
            <ElegirPunto alElegir={elegirPunto} />
            {/* cada vez que cambia el punto (por GPS o por clic), centro el mapa ahí */}

            <CentrarEnPunto punto={punto} />

            {/* si ya hay punto elegido, dibujo el pin azul ahí.
                punto && <algo> = "si punto no es null, dibujo <algo>" */}
            {punto && (
              <CircleMarker
                center={punto}
                radius={9}
                pathOptions={{
                  color: "#FFFFFF",
                  weight: 2,
                  fillColor: "#1A73E8",
                  fillOpacity: 1,
                }}
              />
            )}
          </MapContainer>
        </div>

        {/* Comment */}
        <div className={estilos.field}>
          <label htmlFor="comentario" className={estilos.fieldLabel}>
            Comentario (opcional)
          </label>
          <textarea
            id="comentario"
            rows={3}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="Ej: agua hasta la vereda, no se ve el cordón"
            className={estilos.textarea}
            maxLength={200}
          />
          <small className={estilos.smallText}>Máximo 200 caracteres</small>
        </div>

        {/* si hubo un error al enviar (o falta el punto), lo muestro arriba de los botones en rojo */}
        {errorEnvio && <p className={estilos.errorEnvio}>{errorEnvio}</p>}

        {/* Actions */}
        <div className={estilos.actions}>
          <Boton
            icono={<Send size={14} />}
            onClick={handleEnviar}
            disabled={cargando}
          >
            Enviar reporte
          </Boton>
          <Boton
            variante="secundario"
            icono={<X size={14} />}
            onClick={() => navigate("/mi-perfil")}
          >
            Cancelar
          </Boton>
        </div>
      </div>

      <BannerInfo titulo="Información orientativa, no de emergencia">
        La información es reportada por vecinos y clasificada por una
        inteligencia artificial que puede equivocarse. TapePorãApp no reemplaza
        a Defensa Civil ni a los servicios de emergencia.
      </BannerInfo>
    </div>
  );
}
