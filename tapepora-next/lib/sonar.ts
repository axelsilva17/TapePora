import type { GotaEstado } from "@/components/Gota";

/** Sonido "gota": pico agudo que cae + filtro; best-effort (autoplay/permissions). */
export function sonar(estado: GotaEstado, volumen: number) {
  try {
    if (volumen <= 0) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filtro = ctx.createBiquadFilter();
    osc.connect(filtro); filtro.connect(gain); gain.connect(ctx.destination);

    const ahora = ctx.currentTime;
    const duracion = estado === "pensando" ? 0.09 : estado === "sugerencias" ? 0.13 : 0.11;
    const inicio = estado === "error" ? 900 : estado === "sugerencias" ? 1500 : 1200;
    const fin = estado === "error" ? 160 : estado === "sugerencias" ? 260 : 220;
    const vol = Math.min(Math.max(volumen, 0), 1);

    osc.type = "sine";
    osc.frequency.setValueAtTime(inicio, ahora);
    osc.frequency.exponentialRampToValueAtTime(fin, ahora + duracion);
    filtro.type = "lowpass"; filtro.frequency.setValueAtTime(2400, ahora); filtro.Q.setValueAtTime(4, ahora);
    gain.gain.setValueAtTime(0.0001, ahora);
    gain.gain.exponentialRampToValueAtTime(0.055 * vol, ahora + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);
    osc.start(ahora); osc.stop(ahora + duracion + 0.02);
    osc.onended = () => void ctx.close();
  } catch { /* best-effort */ }
}

export const CLAVE_VOLUMEN = "tapepora.copiloto.volumen";
export const CLAVE_PRESENTADO = "tapepora.tiky.presentado";
export const CLAVE_DESCARTADOS = "tapepora.copiloto.descartados";
export const CLAVE_POSICION = "tapepora.copiloto.posicion";

export function leerVolumen(): number { try { const v = Number(localStorage.getItem(CLAVE_VOLUMEN) ?? "0.6"); return Number.isFinite(v) ? Math.min(Math.max(v, 0), 1) : 0.6; } catch { return 0.6; } }
export function guardarVolumen(v: number): void { try { localStorage.setItem(CLAVE_VOLUMEN, String(v)); } catch { /* sin persistencia */ } }
export function leerDescartados(): string[] { try { const p = JSON.parse(localStorage.getItem(CLAVE_DESCARTADOS) ?? "[]"); return Array.isArray(p) ? p.filter((x): x is string => typeof x === "string") : []; } catch { return []; } }
export function guardarDescartados(ids: string[]): void { try { localStorage.setItem(CLAVE_DESCARTADOS, JSON.stringify(ids)); } catch { /* sin persistencia */ } }
