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

/**
 * One request for every live screen. Returns null on 401/500 or an unexpected body so
 * callers keep whatever they are already showing.
 */
export async function obtenerPanel(): Promise<PanelSincronizacion | null> {
  try {
    const respuesta = await fetch("/api/sincronizacion/panel", { credentials: "include" });
    if (!respuesta.ok) return null;
    const datos: unknown = await respuesta.json();
    if (datos === null || typeof datos !== "object" || Array.isArray(datos)) return null;
    const panel = datos as PanelSincronizacion;
    if (!Array.isArray(panel.reportes) || !Array.isArray(panel.tareas)) return null;
    return panel;
  } catch {
    return null;
  }
}
