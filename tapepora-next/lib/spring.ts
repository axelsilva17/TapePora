/** Spring simple reutilizado (no re-renderiza en cada frame en el caller). */
export function spring(s: { p: number; v: number }, target: number, k = 0.18, d = 0.78) { s.v = (s.v + (target - s.p) * k) * d; s.p += s.v; }
