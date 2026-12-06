import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Circle, MapContainer, TileLayer, useMap } from "react-leaflet";
import { Volume2, VolumeX } from "lucide-react";

import {
  obtenerResumenSituacion,
  obtenerSugerenciasZonaCortada,
  type ResumenSituacion,
  type ZonaCortadaSugerida,
} from "../../api/copiloto";
import { crearZonaCortada, levantarZonaCortada, vincularZonaCortada, type ZonaCortada } from "../../api/zonas";
import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import { Gota, type GotaEstado } from "./Gota";
import { ParesSimilares } from "./ParesSimilares";
import { ParteTurno } from "./ParteTurno";
import { PrioridadesTurno } from "./PrioridadesTurno";
import estilos from "./CopilotoOperativo.module.css";

type Sugerencia = ZonaCortadaSugerida & { id: string };
type Posicion = { x: number; y: number };
type Tamano = { w: number; h: number };

const CLAVE_POSICION = "tapepora.copiloto.posicion";
const CLAVE_DESCARTADOS = "tapepora.copiloto.descartados";
const CLAVE_VOLUMEN = "tapepora.copiloto.volumen";
const CLAVE_PRESENTADO = "tapepora.tiky.presentado";
const COLOR_SUGERENCIA = "#0E7C86";
const PANEL_MIN_WIDTH = 280;
const PANEL_MIN_HEIGHT = 180;

const PESTANAS = [
  { id: "resumen", etiqueta: "Situación" },
  { id: "parte", etiqueta: "Turno" },
  { id: "parecidos", etiqueta: "Parecidos" },
] as const;

type PestanaId = (typeof PESTANAS)[number]["id"];

/** Saludo según el turno del día: mañana, tarde o noche. */
function saludoPorHora(fecha = new Date()): string {
  const hora = fecha.getHours();
  if (hora >= 5 && hora < 12) return "Buen día";
  if (hora >= 12 && hora < 20) return "Buenas tardes";
  return "Buenas noches";
}

function idSugerencia(s: ZonaCortadaSugerida): string {
  return s.reporteIds.length ? s.reporteIds.join("-") : `${s.lat}-${s.lng}`;
}

function leerPosicion(): Posicion | null {
  try {
    const valor = window.localStorage.getItem(CLAVE_POSICION);
    if (!valor) return null;
    const parsed = JSON.parse(valor) as Partial<Posicion>;
    if (typeof parsed.x === "number" && typeof parsed.y === "number") return { x: parsed.x, y: parsed.y };
  } catch {
    // ignore
  }
  return null;
}

function guardarPosicion(posicion: Posicion | null) {
  try {
    if (posicion) window.localStorage.setItem(CLAVE_POSICION, JSON.stringify(posicion));
    else window.localStorage.removeItem(CLAVE_POSICION);
  } catch {
    // ignore
  }
}

function leerDescartados(): string[] {
  try {
    const valor = window.localStorage.getItem(CLAVE_DESCARTADOS);
    const parsed = valor ? JSON.parse(valor) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function guardarDescartados(ids: string[]) {
  try {
    window.localStorage.setItem(CLAVE_DESCARTADOS, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function leerVolumen(): number {
  try {
    const valor = Number(window.localStorage.getItem(CLAVE_VOLUMEN) ?? "0.6");
    return Number.isFinite(valor) ? limitar(valor, 0, 1) : 0.6;
  } catch {
    return 0.6;
  }
}

function guardarVolumen(volumen: number) {
  try {
    window.localStorage.setItem(CLAVE_VOLUMEN, String(volumen));
  } catch {
    // ignore
  }
}

function limitar(valor: number, min: number, max: number) {
  return Math.min(Math.max(valor, min), max);
}

function spring(s: { p: number; v: number }, target: number, k = 0.18, d = 0.78) {
  s.v = (s.v + (target - s.p) * k) * d;
  s.p += s.v;
}

function sonar(estado: GotaEstado, volumen: number) {
  try {
    if (volumen <= 0) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    void ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filtro = ctx.createBiquadFilter();

    osc.connect(filtro);
    filtro.connect(gain);
    gain.connect(ctx.destination);

    const ahora = ctx.currentTime;
    const duracion = estado === "pensando" ? 0.09 : estado === "sugerencias" ? 0.13 : 0.11;
    const inicio = estado === "error" ? 900 : estado === "sugerencias" ? 1500 : 1200;
    const fin = estado === "error" ? 160 : estado === "sugerencias" ? 260 : 220;

    // "gota": pico agudo rápido que cae a frecuencia grave + filtro suave
    osc.type = "sine";
    osc.frequency.setValueAtTime(inicio, ahora);
    osc.frequency.exponentialRampToValueAtTime(fin, ahora + duracion);
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(2400, ahora);
    filtro.Q.setValueAtTime(4, ahora);

    gain.gain.setValueAtTime(0.0001, ahora);
    gain.gain.exponentialRampToValueAtTime(0.055 * limitar(volumen, 0, 1), ahora + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);

    osc.start(ahora);
    osc.stop(ahora + duracion + 0.02);
    osc.onended = () => void ctx.close();
  } catch {
    // Sonido best-effort: autoplay/permissions del navegador pueden bloquearlo.
  }
}

function AjustarMapa({ activo }: { activo: boolean }) {
  const mapa = useMap();
  useEffect(() => {
    // La pestaña activa puede pasar de oculta a visible: Leaflet necesita que
    // le avisemos del nuevo tamaño para dibujar las tiles en su sitio.
    if (!activo) return;
    const id = window.setTimeout(() => mapa.invalidateSize(), 50);
    return () => window.clearTimeout(id);
  }, [activo, mapa]);
  return null;
}

function MapaSugerencia({ sugerencia, activo }: { sugerencia: Sugerencia; activo: boolean }) {
  return (
    <div className={estilos.mapaSugerencia}>
      <MapContainer center={[sugerencia.lat, sugerencia.lng]} zoom={16} scrollWheelZoom={false} dragging={false} attributionControl={false}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Circle
          center={[sugerencia.lat, sugerencia.lng]}
          radius={90}
          pathOptions={{ color: COLOR_SUGERENCIA, fillColor: COLOR_SUGERENCIA, fillOpacity: 0.1, weight: 1, dashArray: "4 4" }}
        />
        <AjustarMapa activo={activo} />
      </MapContainer>
    </div>
  );
}

// Copiloto del COE: sugiere, no decide. Aceptar/Editar/Descartar siempre acciones humanas.
export function CopilotoOperativo() {
  const raizRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const gotaSpringRef = useRef({
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
    tilt: { p: 0, v: 0 },
    str: { p: 0, v: 0 },
    raf: 0,
  });
  const resizeDragRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);
  const panelDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const volumeDragRef = useRef<{ startX: number; origVol: number; moved: boolean } | null>(null);
  const volumeAnimTimerRef = useRef<number | null>(null);
  const arrastrandoRef = useRef(false);
  const descartadosRef = useRef<string[]>(leerDescartados());
  const volumenRef = useRef(leerVolumen());
  const primerEstadoRef = useRef(true);
  const pestanaRefs = useRef<Record<PestanaId, HTMLButtonElement | null>>({
    resumen: null,
    parte: null,
    parecidos: null,
  });

  const [abierto, setAbierto] = useState(false);
  const [pestana, setPestana] = useState<PestanaId>("resumen");
  const [resumen, setResumen] = useState<ResumenSituacion | null>(null);
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [estado, setEstado] = useState<GotaEstado>("reposo");
  const [posicion, setPosicion] = useState<Posicion | null>(() => leerPosicion());
  const [panelPos, setPanelPos] = useState<Posicion | null>(null);
  const [tamano, setTamano] = useState<Tamano | null>(null);
  const [, setDescartados] = useState<string[]>(() => leerDescartados());
  const [editando, setEditando] = useState<Sugerencia | null>(null);
  const [editandoDescripcion, setEditandoDescripcion] = useState("");
  const [editandoDireccion, setEditandoDireccion] = useState("");
  const [ultimaCreada, setUltimaCreada] = useState<ZonaCortada | null>(null);
  const [volumen, setVolumen] = useState<number>(() => volumenRef.current);
  const [ajustandoVolumen, setAjustandoVolumen] = useState(false);
  const [agarrada, setAgarrada] = useState(false);
  const [saludo, setSaludo] = useState<string | null>(null);
  const [saludoSaliendo, setSaludoSaliendo] = useState(false);
  const [saludoAbajo, setSaludoAbajo] = useState(false);
  const [saludoIzquierda, setSaludoIzquierda] = useState(false);
  const saludoHechoRef = useRef(false);
  const [aviso, setAviso] = useState(false);
  const { usuario } = useAutenticacion();
  const volumenAntesMuteRef = useRef(volumenRef.current > 0 ? volumenRef.current : 0.6);

  const pendientes = sugerencias.length;

  // Saludo de bienvenida: el saludo por turno aparece siempre que se entra;
  // la presentación de Tiky, una sola vez por usuario.
  useEffect(() => {
    if (!usuario || saludoHechoRef.current) return;
    saludoHechoRef.current = true;

    const nombre = usuario.nombre?.trim() || usuario.nombreUsuario;
    const saludoHora = saludoPorHora();

    let presentarse = false;
    try {
      if (localStorage.getItem(CLAVE_PRESENTADO) !== usuario.id) {
        presentarse = true;
        localStorage.setItem(CLAVE_PRESENTADO, usuario.id);
      }
    } catch {
      // Sin storage no hay forma de recordar que ya se presentó: preferimos
      // presentarla de más antes que no presentarla nunca.
      presentarse = true;
    }

    // Si la gota está pegada a un borde, el globo se abre hacia adentro:
    // arriba no entra si está muy alto, y a la izquierda se saldría de pantalla.
    const caja = raizRef.current?.getBoundingClientRect();
    setSaludoAbajo((caja?.top ?? 0) < 140);
    setSaludoIzquierda((caja?.left ?? window.innerWidth) < 280);

    setSaludo(
      presentarse
        ? `${saludoHora}, ${nombre}. Soy Tiky, estoy acá para ayudarte.`
        : `${saludoHora}, ${nombre}.`,
    );
  }, [usuario]);

  useEffect(() => {
    if (!saludo) return;

    // 5,2 s alcanza para leer el saludo corto y sobra para la presentación.
    // A los 5,2 empieza a desvanecerse y a los 5,8 ya no está: se va un poco
    // antes de que moleste, pero no de golpe.
    setSaludoSaliendo(false);
    const desvanecer = window.setTimeout(() => setSaludoSaliendo(true), 5200);
    const quitar = window.setTimeout(() => setSaludo(null), 5800);

    return () => {
      window.clearTimeout(desvanecer);
      window.clearTimeout(quitar);
    };
  }, [saludo]);

  // Aviso en el logo: hubo un cambio de estado que no viste todavía.
  useEffect(() => {
    setAviso(!abierto && estado !== "reposo" && pendientes === 0);
  }, [estado, abierto, pendientes]);

  const etiquetaEstado = useMemo(() => {
    if (estado === "pensando") return "Tiky está pensando";
    if (estado === "sugerencias") return `Tiky tiene ${pendientes} sugerencias pendientes`;
    if (estado === "error") return "Tiky no está disponible";
    return "Tiky está disponible";
  }, [estado, pendientes]);

  async function recargar() {
    setEstado("pensando");
    try {
      const [r, s] = await Promise.all([
        obtenerResumenSituacion(60).catch(() => null),
        obtenerSugerenciasZonaCortada().catch(() => [] as ZonaCortadaSugerida[]),
      ]);

      const lista = s
        .map((x) => ({ ...x, id: idSugerencia(x) }))
        .filter((x) => !descartadosRef.current.includes(x.id));
      setResumen(r);
      setSugerencias(lista);
      setEstado(lista.length > 0 ? "sugerencias" : "reposo");
    } catch {
      setEstado("error");
    }
  }

  useEffect(() => {
    recargar();
  }, []);

  useEffect(() => {
    if (primerEstadoRef.current) {
      primerEstadoRef.current = false;
      return;
    }
    sonar(estado, volumenRef.current);
  }, [estado]);

  // Mirada de reojo: cada 8-15 s mira a un costado y vuelve. Sin rAF, solo dos
  // setTimeout: uno espera, otro retira la clase que dispara el @keyframes.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raiz = botonRef.current;
    if (!raiz) return;
    const elemento: HTMLButtonElement = raiz;

    let vivo = true;
    let espera = 0;
    let gesto = 0;

    function programar() {
      if (!vivo) return;
      espera = window.setTimeout(() => {
        if (!vivo) return;
        // Si la estás arrastrando, no la distraigas: reintenta en un rato.
        if (dragRef.current) {
          programar();
          return;
        }
        const lado = Math.random() < 0.5 ? -1 : 1;
        elemento.style.setProperty("--reojo-x", `${(lado * (2.2 + Math.random() * 0.9)).toFixed(2)}px`);
        elemento.classList.add("copiloto-reojo");
        gesto = window.setTimeout(() => {
          if (!vivo) return;
          elemento.classList.remove("copiloto-reojo");
          programar();
        }, 1300);
      }, 8000 + Math.random() * 7000);
    }

    programar();

    return () => {
      vivo = false;
      window.clearTimeout(espera);
      window.clearTimeout(gesto);
      elemento.classList.remove("copiloto-reojo");
    };
  }, []);

  // Mantiene la gota dentro de la pantalla cuando cambia el tamaño de la ventana,
  // o si la posición guardada quedó fuera de rango en una pantalla más chica.
  useEffect(() => {
    function mantenerVisible() {
      const boton = botonRef.current;
      if (!boton) return;
      setPosicion((actual) => {
        if (!actual) return actual;
        const margen = 8;
        const next = {
          x: limitar(actual.x, margen, Math.max(margen, window.innerWidth - boton.offsetWidth - margen)),
          y: limitar(actual.y, margen, Math.max(margen, window.innerHeight - boton.offsetHeight - margen)),
        };
        if (next.x === actual.x && next.y === actual.y) return actual;
        guardarPosicion(next);
        return next;
      });
    }

    mantenerVisible();
    window.addEventListener("resize", mantenerVisible);
    return () => window.removeEventListener("resize", mantenerVisible);
  }, []);

  // loop líquido spring; no re-renderiza en cada pointermove
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function frame() {
      const s = gotaSpringRef.current;
      const boton = botonRef.current;

      if (boton && !reduce) {
        const speed = Math.hypot(s.vx, s.vy);
        const drag = dragRef.current;

        spring(s.tilt, drag ? limitar(-s.vx * 0.8, -20, 20) : 0);
        spring(s.str, drag ? Math.min(speed * 0.012, 0.2) : 0, 0.2, 0.7);

        boton.style.setProperty("--rot", `${s.tilt.p}deg`);
        boton.style.setProperty("--sy", String(1 + s.str.p));
        boton.style.setProperty("--sx", String(1 - s.str.p * 0.6));
        boton.style.setProperty("--mx", `${limitar(s.vx * 0.4, -2.5, 2.5)}`);
        boton.style.setProperty("--my", `${limitar(s.vy * 0.4, -2.5, 2.5)}`);
      }

      s.vx *= 0.8;
      s.vy *= 0.8;

      const activo = dragRef.current || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01 || Math.abs(s.tilt.v) > 0.001 || Math.abs(s.str.v) > 0.001;
      s.raf = activo ? window.requestAnimationFrame(frame) : 0;
    }

    function iniciar() {
      if (!gotaSpringRef.current.raf) {
        gotaSpringRef.current.raf = window.requestAnimationFrame(frame);
      }
    }

    (window as unknown as { __copilotoGotaSpring?: () => void }).__copilotoGotaSpring = iniciar;

    return () => {
      window.cancelAnimationFrame(gotaSpringRef.current.raf);
      gotaSpringRef.current.raf = 0;
    };
  }, []);

  useEffect(() => {
    if (!abierto) return;
    panelRef.current?.focus();
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setAbierto(false);
        botonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    botonRef.current?.focus();
  }

  function cambiarVolumen(valor: number) {
    const next = limitar(valor, 0, 1);
    volumenRef.current = next;
    setVolumen(next);
    guardarVolumen(next);
    if (next > 0) volumenAntesMuteRef.current = next;

    setAjustandoVolumen(false);
    if (volumeAnimTimerRef.current) window.clearTimeout(volumeAnimTimerRef.current);
    window.requestAnimationFrame(() => setAjustandoVolumen(true));
    volumeAnimTimerRef.current = window.setTimeout(() => setAjustandoVolumen(false), 280);
  }

  function onVolumePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    volumeDragRef.current = { startX: event.clientX, origVol: volumenRef.current, moved: false };
  }

  function onVolumePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = volumeDragRef.current;
    if (!drag) return;

    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 2) drag.moved = true;
    cambiarVolumen(drag.origVol + dx / 120);
  }

  function onVolumePointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = volumeDragRef.current;
    if (!drag) return;

    volumeDragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);

    if (!drag.moved) {
      cambiarVolumen(volumenRef.current === 0 ? (volumenAntesMuteRef.current || 0.6) : 0);
    }
  }

  function onVolumeKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      cambiarVolumen(volumenRef.current === 0 ? (volumenAntesMuteRef.current || 0.6) : 0);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      cambiarVolumen(volumenRef.current + 0.05);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      cambiarVolumen(volumenRef.current - 0.05);
    }
  }

  const ajustarPanel = useCallback(() => {
    const panel = panelRef.current;
    if (!panel || resizeDragRef.current || panelDragRef.current) return;

    const margen = 8;
    const rect = panel.getBoundingClientRect();
    const left = limitar(rect.left, margen, Math.max(margen, window.innerWidth - rect.width - margen));
    const top = limitar(rect.top, margen, Math.max(margen, window.innerHeight - rect.height - margen));

    setPanelPos((actual) => {
      if (actual && Math.abs(actual.x - left) < 1 && Math.abs(actual.y - top) < 1) return actual;
      return { x: left, y: top };
    });
  }, []);

  const posicionarPanelJuntoABoton = useCallback(() => {
    const panel = panelRef.current;
    const boton = botonRef.current;
    if (!panel || !boton || panelDragRef.current) return;

    const margen = 8;
    const gap = 10;
    const botonRect = boton.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || Math.min(380, window.innerWidth - 32);
    const panelHeight = panel.offsetHeight || Math.min(window.innerHeight * 0.7, 520);

    let left = botonRect.left + botonRect.width - panelWidth;
    let top = botonRect.top - panelHeight - gap;
    if (top < margen) top = botonRect.bottom + gap;

    left = limitar(left, margen, Math.max(margen, window.innerWidth - panelWidth - margen));
    top = limitar(top, margen, Math.max(margen, window.innerHeight - panelHeight - margen));
    setPanelPos({ x: left, y: top });
  }, []);

  useLayoutEffect(() => {
    if (!abierto) return;
    const id = window.requestAnimationFrame(() => window.requestAnimationFrame(posicionarPanelJuntoABoton));
    return () => window.cancelAnimationFrame(id);
  }, [abierto, posicion, sugerencias.length, posicionarPanelJuntoABoton]);

  useEffect(() => {
    if (!abierto || !panelRef.current) return;

    const observador = new ResizeObserver(() => ajustarPanel());
    observador.observe(panelRef.current);
    window.addEventListener("resize", ajustarPanel);

    return () => {
      observador.disconnect();
      window.removeEventListener("resize", ajustarPanel);
    };
  }, [abierto, ajustarPanel]);

  function moverBoton(deltaX: number, deltaY: number) {
    const raiz = raizRef.current;
    const boton = botonRef.current;
    if (!raiz || !boton) return;

    const rect = raiz.getBoundingClientRect();
    const nuevo = {
      x: limitar(rect.left + deltaX, 8, window.innerWidth - boton.offsetWidth - 8),
      y: limitar(rect.top + deltaY, 8, window.innerHeight - boton.offsetHeight - 8),
    };
    setPosicion(nuevo);
    guardarPosicion(nuevo);
  }

  function onPanelPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button")) return;

    const panel = panelRef.current;
    if (!panel) return;

    const rect = panel.getBoundingClientRect();
    panelDragRef.current = { startX: event.clientX, startY: event.clientY, origX: rect.left, origY: rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPanelPointerMove(event: PointerEvent<HTMLElement>) {
    const drag = panelDragRef.current;
    const panel = panelRef.current;
    if (!drag || !panel) return;

    const margen = 8;
    const rect = panel.getBoundingClientRect();
    setPanelPos({
      x: limitar(drag.origX + event.clientX - drag.startX, margen, window.innerWidth - rect.width - margen),
      y: limitar(drag.origY + event.clientY - drag.startY, margen, window.innerHeight - rect.height - margen),
    });
  }

  function onPanelPointerUp(event: PointerEvent<HTMLElement>) {
    if (!panelDragRef.current) return;
    panelDragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function onResizePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const panel = panelRef.current;
    if (!panel) return;

    const rect = panel.getBoundingClientRect();
    resizeDragRef.current = { startX: event.clientX, startY: event.clientY, origW: rect.width, origH: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onResizePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const resize = resizeDragRef.current;
    if (!resize) return;

    const maxW = window.innerWidth - 16;
    const maxH = window.innerHeight - 16;
    setTamano({
      w: limitar(resize.origW + event.clientX - resize.startX, PANEL_MIN_WIDTH, maxW),
      h: limitar(resize.origH + event.clientY - resize.startY, PANEL_MIN_HEIGHT, maxH),
    });
  }

  function onResizePointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (!resizeDragRef.current) return;
    resizeDragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    ajustarPanel();
  }

  function onResizeKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const paso = event.shiftKey ? 32 : 8;
    let dw = 0;
    let dh = 0;

    if (event.key === "ArrowLeft") dw = -paso;
    else if (event.key === "ArrowRight") dw = paso;
    else if (event.key === "ArrowUp") dh = -paso;
    else if (event.key === "ArrowDown") dh = paso;
    else return;

    event.preventDefault();
    event.stopPropagation();

    const panel = panelRef.current;
    const rect = panel?.getBoundingClientRect();
    const baseW = tamano?.w ?? rect?.width ?? PANEL_MIN_WIDTH;
    const baseH = tamano?.h ?? rect?.height ?? PANEL_MIN_HEIGHT;
    setTamano({
      w: limitar(baseW + dw, PANEL_MIN_WIDTH, window.innerWidth - 16),
      h: limitar(baseH + dh, PANEL_MIN_HEIGHT, window.innerHeight - 16),
    });
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const raiz = raizRef.current;
    if (!raiz) return;

    const rect = raiz.getBoundingClientRect();
    dragRef.current = { startX: event.clientX, startY: event.clientY, origX: rect.left, origY: rect.top };
    arrastrandoRef.current = false;
    gotaSpringRef.current.lastX = event.clientX;
    gotaSpringRef.current.lastY = event.clientY;
    gotaSpringRef.current.vx = 0;
    gotaSpringRef.current.vy = 0;
    setAgarrada(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const raiz = raizRef.current;
    const boton = botonRef.current;
    if (!drag || !raiz || !boton) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) arrastrandoRef.current = true;

    setPosicion({
      x: limitar(drag.origX + dx, 8, window.innerWidth - boton.offsetWidth - 8),
      y: limitar(drag.origY + dy, 8, window.innerHeight - boton.offsetHeight - 8),
    });

    const s = gotaSpringRef.current;
    s.vx = event.clientX - s.lastX;
    s.vy = event.clientY - s.lastY;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    (window as unknown as { __copilotoGotaSpring?: () => void }).__copilotoGotaSpring?.();
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;

    dragRef.current = null;
    setAgarrada(false);
    event.currentTarget.releasePointerCapture(event.pointerId);

    const movio = arrastrandoRef.current;
    const boton = botonRef.current;
    const margen = 8;

    setPosicion((actual) => {
      if (!movio || !boton || !actual) {
        guardarPosicion(actual);
        return actual;
      }
      // Se queda donde la soltaste: solo se limita a quedar dentro de la pantalla.
      const next = {
        x: limitar(actual.x, margen, Math.max(margen, window.innerWidth - boton.offsetWidth - margen)),
        y: limitar(actual.y, margen, Math.max(margen, window.innerHeight - boton.offsetHeight - margen)),
      };
      guardarPosicion(next);
      return next;
    });
  }

  function onClickBoton() {
    if (arrastrandoRef.current) {
      arrastrandoRef.current = false;
      return;
    }
    setAbierto((v) => {
      if (!v) setPanelPos(null);
      return !v;
    });
  }

  function onKeyDownBoton(event: KeyboardEvent<HTMLButtonElement>) {
    if (!event.altKey) return;

    const paso = event.shiftKey ? 16 : 4;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moverBoton(-paso, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moverBoton(paso, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moverBoton(0, -paso);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moverBoton(0, paso);
    }
  }

  // Pestañas con activación automática: flechas y Home/End mueven el foco,
  // y el foco mueve la pestaña activa (roving tabindex).
  function onPestanaKeyDown(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const total = PESTANAS.length;
    let destino: number;

    if (event.key === "ArrowRight") destino = (indice + 1) % total;
    else if (event.key === "ArrowLeft") destino = (indice - 1 + total) % total;
    else if (event.key === "Home") destino = 0;
    else if (event.key === "End") destino = total - 1;
    else return;

    event.preventDefault();
    const siguiente = PESTANAS[destino];
    setPestana(siguiente.id);
    pestanaRefs.current[siguiente.id]?.focus();
  }

  async function aceptar(s: Sugerencia) {
    try {
      const zona = await crearZonaCortada({
        descripcion: s.descripcion.trim() || "Zona cortada sugerida",
        direccion: s.direccion?.trim() || null,
        lat: s.lat,
        lng: s.lng,
        reporteId: s.reporteIds[0] ?? null,
      });

      // vincular todos los reportes que originaron la sugerencia, no solo el primero
      await Promise.all(
        s.reporteIds
          .slice(1)
          .map((reporteId) => vincularZonaCortada(zona.id, { reporteId, tareaId: null }).catch(() => undefined)),
      );

      descartar(s.id);
      setUltimaCreada(zona);
      setMensaje("Zona cortada creada. Revisala en Zonas cortadas.");
      await recargar();
    } catch {
      setMensaje("No se pudo crear la zona. Revisá los datos.");
      setEstado("error");
    }
  }

  async function deshacer() {
    if (!ultimaCreada) return;
    try {
      await levantarZonaCortada(ultimaCreada.id);
      setUltimaCreada(null);
      setMensaje("Zona levantada.");
      await recargar();
    } catch {
      setMensaje("No se pudo deshacer.");
    }
  }

  function descartar(id: string) {
    setSugerencias((actual) => {
      const next = actual.filter((s) => s.id !== id);
      setEstado(next.length > 0 ? "sugerencias" : "reposo");
      return next;
    });
    const next = descartadosRef.current.includes(id) ? descartadosRef.current : [...descartadosRef.current, id];
    descartadosRef.current = next;
    guardarDescartados(next);
    setDescartados(next);
  }

  function editar(s: Sugerencia) {
    setEditando(s);
    setEditandoDescripcion(s.descripcion);
    setEditandoDireccion(s.direccion ?? "");
  }

  function guardarEdicion() {
    if (!editando) return;
    const editada = { ...editando, descripcion: editandoDescripcion, direccion: editandoDireccion.trim() || null };
    setEditando(null);
    void aceptar(editada);
  }

  return (
    <div
      ref={raizRef}
      className={estilos.raiz}
      style={posicion ? { left: posicion.x, top: posicion.y, right: "auto", bottom: "auto", insetInlineEnd: "auto", insetBlockEnd: "auto" } : undefined}
    >
      {abierto ? (
        <section
          ref={panelRef}
          className={estilos.panel}
          id="copiloto-panel"
          aria-label="Tiky, asistente del COE"
          aria-modal="false"
          role="dialog"
          tabIndex={-1}
          style={{
            ...(panelPos ? { left: panelPos.x, top: panelPos.y, right: "auto", bottom: "auto", insetInlineEnd: "auto", insetBlockEnd: "auto" } : {}),
            ...(tamano ? { width: tamano.w, height: tamano.h } : {}),
          }}
        >
          <header
            className={estilos.encabezado}
            onPointerDown={onPanelPointerDown}
            onPointerMove={onPanelPointerMove}
            onPointerUp={onPanelPointerUp}
            onPointerCancel={onPanelPointerUp}
          >
            <div className={estilos.titulo}>
              <Gota estado={estado} className={estilos.gotaMini} />
              <div>
                <strong>Tiky</strong>
                <p>Sugiere; el COE confirma.</p>
              </div>
            </div>
            <div className={estilos.controlesEncabezado}>
              <button
                type="button"
                className={`${estilos.sonidoBoton} ${ajustandoVolumen ? estilos.sonidoAjuste : ""}`}
                style={{ "--volumen-porcentaje": `${Math.round(volumen * 100)}%` } as CSSProperties}
                aria-label={volumen === 0 ? `Activar sonido (${Math.round(volumenAntesMuteRef.current * 100)}%)` : `Sonido ${Math.round(volumen * 100)}%, clic para silenciar, arrastrá izquierda/derecha para ajustar`}
                aria-pressed={volumen === 0}
                title="Clic: silenciar/activar. Arrastrá izquierda/derecha: bajar/subir volumen."
                onPointerDown={onVolumePointerDown}
                onPointerMove={onVolumePointerMove}
                onPointerUp={onVolumePointerUp}
                onPointerCancel={onVolumePointerUp}
                onKeyDown={onVolumeKeyDown}
              >
                {volumen === 0 ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
              </button>
              <button type="button" className={estilos.iconoBoton} aria-label="Cerrar a Tiky" onClick={cerrar}>
                ✕
              </button>
            </div>
          </header>

          <div className={estilos.pestanas} role="tablist" aria-label="Secciones de Tiky">
            {PESTANAS.map((p, indice) => {
              const activa = pestana === p.id;
              return (
                <button
                  key={p.id}
                  ref={(elemento) => { pestanaRefs.current[p.id] = elemento; }}
                  type="button"
                  role="tab"
                  id={`tiky-tab-${p.id}`}
                  aria-controls={`tiky-panel-${p.id}`}
                  aria-selected={activa}
                  tabIndex={activa ? 0 : -1}
                  className={activa ? `${estilos.pestana} ${estilos.pestanaActiva}` : estilos.pestana}
                  onClick={() => setPestana(p.id)}
                  onKeyDown={(evento) => onPestanaKeyDown(evento, indice)}
                >
                  {p.etiqueta}
                </button>
              );
            })}
          </div>

          <div
            className={estilos.contenido}
            role="tabpanel"
            id="tiky-panel-resumen"
            aria-labelledby="tiky-tab-resumen"
            tabIndex={0}
            hidden={pestana !== "resumen"}
          >
            <PrioridadesTurno visible={pestana === "resumen"} />

            <article className={estilos.tarjeta}>
              <span className={estilos.tipo}>Resumen de la última hora</span>
              <p className={estilos.motivo}>{resumen?.texto ?? "Sin datos recientes."}</p>
              {resumen ? (
                <p className={estilos.meta}>
                  {resumen.total} reportes · {resumen.criticos} críticos · actualizado {new Date(resumen.hasta).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
                </p>
              ) : null}
              <div className={estilos.acciones}>
                <button type="button" onClick={recargar}>Actualizar</button>
              </div>
            </article>

            {sugerencias.map((s) => (
              <article key={s.id} className={estilos.tarjeta}>
                <span className={estilos.tipo}>Zona cortada sugerida</span>
                <p className={estilos.motivo}>{s.mensaje}</p>
                {editando?.id === s.id ? (
                  <div className={estilos.editor}>
                    <label>Descripción<input value={editandoDescripcion} onChange={(e) => setEditandoDescripcion(e.target.value)} /></label>
                    <label>Dirección<input value={editandoDireccion} onChange={(e) => setEditandoDireccion(e.target.value)} /></label>
                    <div className={estilos.acciones}>
                      <button type="button" className={estilos.aceptar} onClick={guardarEdicion}>Guardar y aceptar</button>
                      <button type="button" onClick={() => setEditando(null)}>Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <p className={estilos.detalle}>{s.descripcion}</p>
                )}
                <MapaSugerencia sugerencia={s} activo={pestana === "resumen"} />
                <p className={estilos.meta}>
                  {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                  {s.reporteIds.length > 0 ? ` · ${s.reporteIds.length} reportes` : ""}
                </p>
                <div className={estilos.acciones}>
                  <button type="button" className={estilos.aceptar} onClick={() => aceptar(s)}>Aceptar</button>
                  <button type="button" onClick={() => editar(s)}>Editar</button>
                  <button type="button" onClick={() => descartar(s.id)}>Descartar</button>
                </div>
              </article>
            ))}

            {sugerencias.length === 0 ? <p className={estilos.vacio}>Sin sugerencias pendientes.</p> : null}
            {mensaje ? <p className={estilos.mensaje} role="status">{mensaje}</p> : null}
            {ultimaCreada ? <button type="button" onClick={deshacer}>Deshacer creación</button> : null}
            {estado === "error" ? <p className={estilos.error} role="alert">Tiky no está disponible.</p> : null}
          </div>

          <div
            className={estilos.contenido}
            role="tabpanel"
            id="tiky-panel-parte"
            aria-labelledby="tiky-tab-parte"
            tabIndex={0}
            hidden={pestana !== "parte"}
          >
            <ParteTurno visible={pestana === "parte"} />
          </div>

          <div
            className={estilos.contenido}
            role="tabpanel"
            id="tiky-panel-parecidos"
            aria-labelledby="tiky-tab-parecidos"
            tabIndex={0}
            hidden={pestana !== "parecidos"}
          >
            <ParesSimilares visible={pestana === "parecidos"} />
          </div>

          <button
            type="button"
            className={estilos.resizeHandle}
            aria-label="Redimensionar el panel de Tiky"
            title="Arrastrá para achicar o agrandar; flechas ajustan"
            onPointerDown={onResizePointerDown}
            onPointerMove={onResizePointerMove}
            onPointerUp={onResizePointerUp}
            onPointerCancel={onResizePointerUp}
            onKeyDown={onResizeKeyDown}
          />
        </section>
      ) : null}

      {saludo ? (
        <p
          className={[
            estilos.saludo,
            saludoAbajo ? estilos.saludoAbajo : "",
            saludoIzquierda ? estilos.saludoIzquierda : "",
            saludoSaliendo ? estilos.saludoSaliendo : "",
          ]
            .filter(Boolean)
            .join(" ")}
          role="status"
        >
          {saludo}
        </p>
      ) : null}

      <button
        ref={botonRef}
        type="button"
        className={`${estilos.flotante} ${estilos[`flotante-${estado}`] ?? ""} ${agarrada ? estilos.agarrada : ""}`}
        aria-label={etiquetaEstado}
        aria-expanded={abierto}
        aria-controls="copiloto-panel"
        title="Arrastrá para mover; Alt+flechas ajusta"
        onClick={onClickBoton}
        onKeyDown={onKeyDownBoton}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {estado === "pensando" ? (
          <span className={estilos.pensandoFlotante} aria-hidden="true">Pensando...</span>
        ) : null}
        <Gota estado={estado} className={estilos.gota} />
        {estado === "sugerencias" && pendientes > 0 ? (
          <span key={`badge-${estado}-${pendientes}`} className={estilos.badge} aria-hidden="true">{pendientes}</span>
        ) : aviso ? (
          <span key={`aviso-${estado}`} className={estilos.aviso} aria-hidden="true" />
        ) : null}
      </button>

      <span className={estilos.sr} role="status" aria-live="polite">{etiquetaEstado}</span>
    </div>
  );
}
