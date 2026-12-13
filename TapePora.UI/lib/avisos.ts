/**
 * Avisos al vecino cuando su reporte cambia de estado.
 *
 * Mobile first: a short tone plus vibration while the page is open, and a system
 * notification when the tab is in the background. Everything degrades to a no-op
 * when the browser does not support it, so callers never need to check.
 */

type ConstructorAudio = typeof AudioContext;

let contextoAudio: AudioContext | null = null;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const ventana = window as Window & { webkitAudioContext?: ConstructorAudio };
  const global = globalThis as { AudioContext?: ConstructorAudio };
  const Constructor = global.AudioContext ?? ventana.webkitAudioContext;
  if (!Constructor) return null;
  if (contextoAudio === null) {
    try {
      contextoAudio = new Constructor();
    } catch {
      return null;
    }
  }
  return contextoAudio;
}

/**
 * Browsers only allow audio after a user gesture. Call this from one (a tap or a
 * key press) so a later status change can actually be heard.
 */
export function prepararSonido(): void {
  const contexto = obtenerContexto();
  if (contexto !== null && contexto.state === "suspended") {
    void contexto.resume().catch(() => {});
  }
}

/** Two short tones, loud enough to notice without startling anyone. */
export function sonarAviso(): void {
  const contexto = obtenerContexto();
  if (contexto === null) return;
  if (contexto.state === "suspended") void contexto.resume().catch(() => {});

  const inicio = contexto.currentTime;
  for (const [indice, frecuencia] of [880, 1174.66].entries()) {
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    const arranque = inicio + indice * 0.18;
    oscilador.type = "sine";
    oscilador.frequency.value = frecuencia;
    ganancia.gain.setValueAtTime(0, arranque);
    ganancia.gain.linearRampToValueAtTime(0.18, arranque + 0.02);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, arranque + 0.16);
    oscilador.connect(ganancia).connect(contexto.destination);
    oscilador.start(arranque);
    oscilador.stop(arranque + 0.18);
  }
}

export function vibrar(): void {
  try {
    navigator.vibrate?.([140, 70, 140]);
  } catch {
    // iOS ignores it; the tone still plays.
  }
}

export type EstadoPermisoAvisos = NotificationPermission | "no-soportado";

export function estadoPermisoAvisos(): EstadoPermisoAvisos {
  if (typeof window === "undefined" || !("Notification" in window)) return "no-soportado";
  return Notification.permission;
}

/** Must be called from a user gesture: browsers reject it otherwise. */
export async function pedirPermisoAvisos(): Promise<EstadoPermisoAvisos> {
  if (estadoPermisoAvisos() === "no-soportado") return "no-soportado";
  try {
    return await Notification.requestPermission();
  } catch {
    return estadoPermisoAvisos();
  }
}

/** System notification, only when the person already allowed them. */
export function notificar(titulo: string, cuerpo: string): boolean {
  if (estadoPermisoAvisos() !== "granted") return false;
  try {
    const aviso = new Notification(titulo, {
      body: cuerpo,
      tag: "tapepora-reporte",
      icon: "/recursos/imagenes/tapepora-logo.svg",
    });
    aviso.onclick = () => {
      window.focus();
      aviso.close();
    };
    return true;
  } catch {
    return false;
  }
}

/**
 * One real change happened: always try the tone and the vibration, and raise a
 * system notification only while the page is hidden (the on-screen banner covers
 * the visible case).
 */
export function avisarCambio(titulo: string, cuerpo: string): void {
  sonarAviso();
  vibrar();
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    notificar(titulo, cuerpo);
  }
}
