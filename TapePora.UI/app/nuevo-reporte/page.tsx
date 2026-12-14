"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";

import type { Punto } from "@/components/MapaPunto";
import { mostrarAviso } from "@/lib/avisoFlotante";

const MapaPunto = dynamic(() => import("@/components/MapaPunto"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-md bg-slate-100" />,
});

interface CrearReporteDatos {
  descripcion: string;
  fotoUrl: string | null;
  lat: number;
  lng: number;
  direccion?: string | null;
}

async function subirFoto(foto: File): Promise<string> {
  const formulario = new FormData();
  formulario.append("foto", foto); // el nombre del campo coincide con el controller

  const respuesta = await fetch("/api/reportes/foto", {
    method: "POST",
    body: formulario, // sin Content-Type: el navegador lo arma para FormData
    credentials: "include",
  });

  if (!respuesta.ok) throw new Error(`No se pudo subir la foto: ${respuesta.status}`);
  const datos = (await respuesta.json()) as { url: string };
  return datos.url;
}

async function crearReporte(datos: CrearReporteDatos): Promise<void> {
  const respuesta = await fetch("/api/reportes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(datos),
    credentials: "include",
  });
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
}

const ES_COORDS = /^-?\d+\.\d+,\s*-?\d+\.\d+$/;
function esMensajeEstado(texto: string): boolean {
  return (
    !texto ||
    texto.startsWith("Buscando") ||
    texto.startsWith("No pude") ||
    texto.startsWith("Tu navegador") ||
    ES_COORDS.test(texto)
  );
}

export default function NuevoReporte() {
  const [cargando, setCargando] = useState(false);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [archivoFoto, setArchivoFoto] = useState<File | null>(null);
  const [ubicacion, setUbicacion] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [punto, setPunto] = useState<Punto | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const comentarioRef = useRef<HTMLTextAreaElement>(null);

  const elegirPunto = (lat: number, lng: number) => {
    setPunto([lat, lng]);
    setUbicacion((actual) => {
      const texto = actual.trim();
      if (!texto || esMensajeEstado(texto) || ES_COORDS.test(texto)) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      return actual;
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoSrc(url);
      setArchivoFoto(file);
    }
  };

  const handleUsarGps = () => {
    if (!navigator.geolocation) {
      setUbicacion("Tu navegador no permite usar la ubicación. Tocá el mapa.");
      return;
    }
    setUbicacion("Buscando tu ubicación...");
    navigator.geolocation.getCurrentPosition(
      (posicion) => elegirPunto(posicion.coords.latitude, posicion.coords.longitude),
      () => setUbicacion("No pude obtener tu ubicación. Tocá el mapa para marcar el lugar."),
    );
  };

  const handleEnviar = async () => {
    if (punto === null) {
      setErrorEnvio("Marcá el lugar en el mapa o usá el GPS antes de enviar.");
      return;
    }

    if (comentario.trim().length === 0) {
      setErrorEnvio("Contanos qué está pasando: sin un comentario la cuadrilla no sabe qué llevar.");
      comentarioRef.current?.focus();
      return;
    }

    setErrorEnvio("");
    setCargando(true);
    try {
      let fotoUrl: string | null = null;
      if (archivoFoto !== null) fotoUrl = await subirFoto(archivoFoto);

      const direccionRaw = ubicacion.trim();
      const direccion = esMensajeEstado(direccionRaw) ? null : direccionRaw;

      await crearReporte({
        descripcion: comentario,
        fotoUrl,
        lat: punto[0],
        lng: punto[1],
        direccion,
      });
      setEnviado(true);
      mostrarAviso("¡Reporte enviado! Gracias por avisar");
    } catch {
      setErrorEnvio("No se pudo enviar el reporte. Probá de nuevo en un rato.");
      mostrarAviso("No se pudo enviar el reporte", "error");
    } finally {
      setCargando(false);
    }
  };

  const handleNuevoReporte = () => {
    setEnviado(false);
    setPhotoSrc(null);
    setArchivoFoto(null);
    setUbicacion("");
    setComentario("");
  };

  if (enviado) {
    return (
      <section className="space-y-6">
        <div className="rounded-lg border border-green-200 bg-green-50 p-8 text-center">
          <h1 className="text-xl font-semibold">Reporte enviado</h1>
          <p className="mt-2 text-sm text-slate-600">
            Estamos clasificándolo con IA. Recibirás la clasificación en unos minutos.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" onClick={handleNuevoReporte} className="tp-boton tp-boton-primario">
              Nuevo reporte
            </button>
            <Link href="/mi-perfil" className="tp-boton tp-boton-secundario">
              Ver mi perfil
            </Link>
          </div>
        </div>
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-medium">Información orientativa, no de emergencia</p>
          <p className="mt-1">
            La información es reportada por vecinos y clasificada por una inteligencia artificial que puede
            equivocarse. TapePoraApp no reemplaza a Defensa Civil ni a los servicios de emergencia.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo reporte</h1>
        <p className="text-sm text-slate-600">Crea un reporte nuevo con foto, ubicación y comentario</p>
      </header>

      <div className="space-y-5 rounded-lg border border-[var(--color-menta)] bg-white p-4 sm:p-6">
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <strong>No te pongas en riesgo para sacar la foto.</strong> Tu seguridad es lo primero.
        </div>

        {/* Foto */}
        <div className="space-y-2">
          <label htmlFor="foto" className="block text-sm font-medium">
            Foto del reporte
          </label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
            className="grid h-40 w-full place-items-center overflow-hidden rounded-md border-2 border-dashed border-[var(--color-menta)] bg-[var(--primitiva-verde-50)] text-sm text-[var(--color-texto-secundario)] hover:border-[var(--color-primario)] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {photoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoSrc} alt="Vista previa de la foto" className="h-full w-full bg-white object-contain" />
            ) : (
              <span>Haz clic o toca para sacar / elegir foto</span>
            )}
          </button>
          <input id="foto" type="file" ref={fileInputRef} accept="image/*" capture="environment" onChange={handlePhotoChange} className="hidden" />
          <p className="text-xs text-slate-500">Se comprime automáticamente para enviarse rápido</p>
        </div>

        {/* GPS + ubicación */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="shrink-0">
            <button type="button" onClick={handleUsarGps} className="tp-boton tp-boton-secundario">
              Usar GPS
            </button>
          </div>
          <div className="flex-1">
            <label htmlFor="ubicacion" className="block text-sm font-medium">
              Dirección o referencia
            </label>
            <input
              id="ubicacion"
              type="text"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              placeholder="Escribí la dirección o usá el mapa/GPS"
              className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            />
            <p className="mt-1 text-xs text-slate-500">Podés editarla manualmente. Si la dejás vacía, se mostrarán las coordenadas.</p>
          </div>
        </div>

        {/* Mapa */}
        <div>
          <span className="block text-sm font-medium">Tocá el mapa para marcar el lugar</span>
          <div className="mt-1">
            <MapaPunto punto={punto} alElegir={elegirPunto} />
          </div>
        </div>

        {/* Comentario */}
        <div>
          <label htmlFor="comentario" className="block text-sm font-medium">
            Comentario (obligatorio)
          </label>
          <textarea
            id="comentario"
            rows={3}
            required
            aria-required="true"
            aria-invalid={errorEnvio.includes("comentario")}
            ref={comentarioRef}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="Ej: agua hasta la vereda, no se ve el cordón"
            maxLength={200}
            className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <p className="mt-1 text-xs text-slate-500">Es lo que le cuenta a la cuadrilla qué se va a encontrar. Máximo 200 caracteres.</p>
        </div>

        {errorEnvio && (
          <p role="alert" className="text-sm text-red-700">
            {errorEnvio}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleEnviar} disabled={cargando} className="tp-boton tp-boton-primario">
            {cargando ? "Enviando…" : "Enviar reporte"}
          </button>
          <Link href="/mi-perfil" className="tp-boton tp-boton-secundario">
            Cancelar
          </Link>
        </div>
      </div>

      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <p className="font-medium">Información orientativa, no de emergencia</p>
        <p className="mt-1">
          La información es reportada por vecinos y clasificada por una inteligencia artificial que puede
          equivocarse. TapePoraApp no reemplaza a Defensa Civil ni a los servicios de emergencia.
        </p>
      </div>
    </section>
  );
}
