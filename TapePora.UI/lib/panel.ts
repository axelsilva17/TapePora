/** Shared client view of the live panel payload (GET /api/sincronizacion/panel). */

export interface ReportePanel {
  id: string;
  numero: number;
  descripcion: string;
  fotoUrl: string | null;
  estado: string;
  lat: number;
  lng: number;
  nivel: string;
  direccion: string | null;
  createdAt: string;
  tareaId: string | null;
  tareaEstado: string | null;
  zonaCortadaId: string | null;
}

export interface TareaPanel {
  id: string;
  reporteId: string;
  reporteNumero: number;
  reporteEstado: string;
  descripcion: string;
  instrucciones: string | null;
  cuadrillaId: string | null;
  cuadrillaNombre: string | null;
  zonaCortadaId: string | null;
  estado: string;
  idUsuarios: string | null;
  asignadaEn: string | null;
  createdAt: string;
}

export interface ContadoresPanel {
  generadoEn: string;
  reportes: {
    total: number;
    pendientes: number;
    clasificados: number;
    conError: number;
    sinTarea: number;
    porNivel: { sinClasificar: number; sePuedePasar: number; precaucion: number; noSePuedePasar: number };
  };
  tareas: { total: number; libres: number; enCamino: number; resueltas: number; sinCuadrilla: number };
  zonas: { vigentes: number; levantadas: number };
  usuarios: { total: number; activos: number; personas: number; operadoresCoe: number; cuadrillas: number; administradores: number };
  cuadrillasActivas: number;
  ultimosReportes: { id: string; descripcion: string; estado: string; nivel: string; direccion: string | null; createdAt: string }[];
  rankingCuadrillas: { nombre: string; resueltas: number }[];
  zonasMasReportadas: { descripcion: string; reportes: number }[];
  reportesPorDia: { fecha: string; reportes: number }[];
}

export interface PanelSincronizacion {
  generadoEn: string;
  reportes: ReportePanel[];
  tareas: TareaPanel[];
  contadores: ContadoresPanel | null;
}

/** Why a panel refresh did not produce data. */
export type MotivoFalloPanel = "sesion" | "permiso" | "red" | "respuesta";

export type ResultadoPanel =
  | { ok: true; panel: PanelSincronizacion }
  | { ok: false; motivo: MotivoFalloPanel };

/**
 * One request for every live screen, with the reason when it fails so screens can
 * say what happened instead of silently looking unchanged.
 */
export async function consultarPanel(): Promise<ResultadoPanel> {
  try {
    const respuesta = await fetch("/api/sincronizacion/panel", { credentials: "include", cache: "no-store" });
    if (respuesta.status === 401) return { ok: false, motivo: "sesion" };
    if (respuesta.status === 403) return { ok: false, motivo: "permiso" };
    if (!respuesta.ok) return { ok: false, motivo: "red" };
    const datos: unknown = await respuesta.json();
    if (datos === null || typeof datos !== "object" || Array.isArray(datos)) return { ok: false, motivo: "respuesta" };
    const panel = datos as PanelSincronizacion;
    if (!Array.isArray(panel.reportes) || !Array.isArray(panel.tareas)) return { ok: false, motivo: "respuesta" };
    return { ok: true, panel };
  } catch {
    return { ok: false, motivo: "red" };
  }
}

/** Human-readable reason for a failed refresh. */
export function mensajeFalloPanel(motivo: MotivoFalloPanel): string {
  if (motivo === "sesion") return "Tu sesión venció. Recargá la página para volver a entrar.";
  if (motivo === "permiso") return "Tu usuario no tiene permiso para ver estos datos.";
  if (motivo === "respuesta") return "El servidor respondió algo inesperado.";
  return "No se pudo conectar con el servidor.";
}

/**
 * Keeps the old signature for screens that only show data. Returns null on any
 * failure so callers keep whatever they are already showing.
 */
export async function obtenerPanel(): Promise<PanelSincronizacion | null> {
  const resultado = await consultarPanel();
  return resultado.ok ? resultado.panel : null;
}
