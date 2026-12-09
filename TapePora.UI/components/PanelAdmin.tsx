import type { ReactNode } from "react";
import { Activity, ClipboardList, FileText, MapPin, Users, type LucideIcon } from "lucide-react";

export interface ReporteReciente {
  id: string;
  descripcion: string;
  estado: string;
  nivel: string;
  direccion: string | null;
  createdAt: string;
}

export interface ResumenEstadisticas {
  generadoEn: string;
  reportes: {
    total: number;
    pendientes: number;
    clasificados: number;
    conError: number;
    sinTarea: number;
    porNivel: {
      sinClasificar: number;
      sePuedePasar: number;
      precaucion: number;
      noSePuedePasar: number;
    };
  };
  tareas: {
    total: number;
    libres: number;
    enCamino: number;
    resueltas: number;
    sinCuadrilla: number;
  };
  zonas: {
    vigentes: number;
    levantadas: number;
  };
  usuarios: {
    total: number;
    activos: number;
    personas: number;
    operadoresCoe: number;
    cuadrillas: number;
    administradores: number;
  };
  cuadrillasActivas: number;
  ultimosReportes: ReporteReciente[];
}

// Semáforo de calles: son los mismos colores del mapa, para que el panel hable
// el idioma visual de la operación.
const semaforo = {
  gris: "var(--color-texto-secundario)",
  transitable: "var(--color-transitable)",
  precaucion: "var(--color-precaucion)",
  cortada: "var(--color-cortada)",
  dorado: "var(--color-acentos)",
} as const;

const etiquetaNivel: Record<string, string> = {
  SinClasificar: "Sin clasificar",
  SePuedePasar: "Se puede pasar",
  Precaucion: "Precaución",
  NoSePuedePasar: "No se puede pasar",
};

const claseNivel: Record<string, string> = {
  SinClasificar: "estadoLibre",
  SePuedePasar: "exito",
  Precaucion: "alerta",
  NoSePuedePasar: "peligro",
};

const etiquetaEstado: Record<string, string> = {
  Pendiente: "Pendiente",
  Clasificado: "Clasificado",
  Error: "Error",
};

const claseEstadoReporte: Record<string, string> = {
  Pendiente: "alerta",
  Clasificado: "exito",
  Error: "peligro",
};

const colorEstado: Record<string, string> = {
  Pendiente: semaforo.precaucion,
  Clasificado: semaforo.transitable,
  Error: semaforo.cortada,
};

function Tarjeta({
  titulo,
  icono: Icono,
  acento,
  tinte,
  children,
  className = "",
}: {
  titulo: string;
  icono: LucideIcon;
  acento: string;
  tinte: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={`relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-lg border border-[var(--color-borde)] bg-white p-5 ${className}`}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: acento }} />
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--color-texto-secundario)]">{titulo}</h2>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radio-item)]" style={{ backgroundColor: tinte, color: acento }}>
          <Icono size={16} aria-hidden />
        </span>
      </div>
      {children}
    </article>
  );
}

function NumeroTotal({ valor }: { valor: number }) {
  return <p className="text-3xl font-bold leading-none tabular-nums text-[var(--color-texto-principal)]">{valor}</p>;
}

function FilaMetrica({ etiqueta, valor, punto }: { etiqueta: string; valor: number; punto: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2 text-sm text-[var(--color-texto-secundario)]">
        <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: punto }} />
        <span className="truncate">{etiqueta}</span>
      </span>
      <span className="text-base font-semibold tabular-nums text-[var(--color-texto-principal)]">{valor}</span>
    </div>
  );
}

function FechaCorta({ iso }: { iso: string }) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return <span className="text-[var(--color-texto-secundario)]">Sin fecha</span>;
  return (
    <span className="text-[var(--color-texto-secundario)]">
      {fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

function EstadoCiudad({ resumen }: { resumen: ResumenEstadisticas }) {
  const { reportes, tareas } = resumen;
  const total = reportes.total;
  const segmentos = [
    { etiqueta: "Sin clasificar", valor: reportes.porNivel.sinClasificar, color: semaforo.gris },
    { etiqueta: "Se puede pasar", valor: reportes.porNivel.sePuedePasar, color: semaforo.transitable },
    { etiqueta: "Precaución", valor: reportes.porNivel.precaucion, color: semaforo.precaucion },
    { etiqueta: "No se puede pasar", valor: reportes.porNivel.noSePuedePasar, color: semaforo.cortada },
  ];
  const pctResueltas = tareas.total > 0 ? Math.round((tareas.resueltas / tareas.total) * 100) : 0;
  const angulo = pctResueltas * 3.6;

  return (
    <section className="rounded-lg border border-[var(--color-borde)] bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--color-texto-secundario)]">Estado de la ciudad</h2>
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-texto-secundario)]">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: semaforo.dorado }} />
              {total} reportes por nivel de clasificación
            </span>
          </div>

          <div
            className="flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--color-neutro-suave)]"
            role="img"
            aria-label="Distribución de reportes por nivel de clasificación"
          >
            {segmentos.map((segmento) => {
              const ancho = total > 0 ? (segmento.valor / total) * 100 : 0;
              if (ancho <= 0) return null;
              return (
                <span
                  key={segmento.etiqueta}
                  className="h-full"
                  style={{ width: `${ancho}%`, backgroundColor: segmento.color }}
                  title={`${segmento.etiqueta}: ${segmento.valor}`}
                />
              );
            })}
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {segmentos.map((segmento) => (
              <li key={segmento.etiqueta} className="flex items-center gap-1.5 text-xs text-[var(--color-texto-secundario)]">
                <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: segmento.color }} />
                {segmento.etiqueta}
                <span className="font-semibold tabular-nums text-[var(--color-texto-principal)]">{segmento.valor}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-3 md:shrink-0">
          <div
            className="relative h-24 w-24 rounded-full"
            style={{ background: `conic-gradient(${semaforo.transitable} ${angulo}deg, var(--color-neutro-suave) ${angulo}deg)` }}
            role="img"
            aria-label={`${pctResueltas}% de las tareas resueltas`}
          >
            <div className="absolute inset-[9px] flex flex-col items-center justify-center rounded-full bg-white">
              <span className="text-xl font-bold tabular-nums text-[var(--color-texto-principal)]">{pctResueltas}%</span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-texto-secundario)]">resueltas</span>
            </div>
          </div>
          <p className="max-w-[120px] text-xs leading-snug text-[var(--color-texto-secundario)]">de {tareas.total} tareas operativas</p>
        </div>
      </div>
    </section>
  );
}

export default function PanelAdmin({ resumen }: { resumen: ResumenEstadisticas }) {
  const { reportes, tareas, zonas, usuarios } = resumen;

  return (
    <div className="space-y-4">
      <EstadoCiudad resumen={resumen} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Tarjeta titulo="Reportes" icono={FileText} acento="var(--color-primario)" tinte="var(--color-primario-suave)">
          <NumeroTotal valor={reportes.total} />
          <div className="flex flex-col gap-2.5">
            <FilaMetrica etiqueta="Pendientes" valor={reportes.pendientes} punto={semaforo.precaucion} />
            <FilaMetrica etiqueta="Clasificados" valor={reportes.clasificados} punto={semaforo.transitable} />
            <FilaMetrica etiqueta="Con error" valor={reportes.conError} punto={semaforo.cortada} />
            <FilaMetrica etiqueta="Sin tarea" valor={reportes.sinTarea} punto={semaforo.gris} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Tareas" icono={ClipboardList} acento="var(--color-acentos)" tinte="var(--color-alerta-suave)">
          <NumeroTotal valor={tareas.total} />
          <div className="flex flex-col gap-2.5">
            <FilaMetrica etiqueta="Libres" valor={tareas.libres} punto={semaforo.gris} />
            <FilaMetrica etiqueta="En camino" valor={tareas.enCamino} punto={semaforo.dorado} />
            <FilaMetrica etiqueta="Resueltas" valor={tareas.resueltas} punto={semaforo.transitable} />
            <FilaMetrica etiqueta="Sin cuadrilla" valor={tareas.sinCuadrilla} punto={semaforo.cortada} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Operación" icono={MapPin} acento="var(--primitiva-verde-500)" tinte="var(--color-primario-suave)">
          <div className="flex flex-col gap-2.5 pt-1">
            <FilaMetrica etiqueta="Zonas vigentes" valor={zonas.vigentes} punto={semaforo.cortada} />
            <FilaMetrica etiqueta="Zonas levantadas" valor={zonas.levantadas} punto={semaforo.transitable} />
            <FilaMetrica etiqueta="Cuadrillas activas" valor={resumen.cuadrillasActivas} punto={semaforo.dorado} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="Usuarios" icono={Users} acento="var(--primitiva-verde-800)" tinte="var(--color-primario-suave)">
          <NumeroTotal valor={usuarios.total} />
          <div className="flex flex-col gap-2.5">
            <FilaMetrica etiqueta="Activos" valor={usuarios.activos} punto={semaforo.transitable} />
            <FilaMetrica etiqueta="Vecinos" valor={usuarios.personas} punto={semaforo.gris} />
            <FilaMetrica etiqueta="COE" valor={usuarios.operadoresCoe} punto={semaforo.dorado} />
            <FilaMetrica etiqueta="Cuadrillas" valor={usuarios.cuadrillas} punto="var(--color-primario)" />
            <FilaMetrica etiqueta="Administradores" valor={usuarios.administradores} punto="var(--color-texto-principal)" />
          </div>
        </Tarjeta>

        <Tarjeta
          titulo="Últimos reportes"
          icono={Activity}
          acento="var(--color-primario)"
          tinte="var(--color-primario-suave)"
          className="md:col-span-2 xl:col-span-4"
        >
          {resumen.ultimosReportes.length === 0 ? (
            <p className="text-sm text-[var(--color-texto-secundario)]">Sin reportes todavía.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {resumen.ultimosReportes.map((reporte) => (
                <li
                  key={reporte.id}
                  className="flex min-w-0 flex-col gap-1 rounded-[var(--radio-item)] border-l-2 bg-[var(--color-neutro-suave)]/40 py-2.5 pl-3 pr-2"
                  style={{ borderColor: colorEstado[reporte.estado] ?? "var(--color-borde)" }}
                >
                  <p className="min-w-0 break-words text-sm font-medium text-[var(--color-texto-principal)]">
                    {reporte.descripcion || "Sin descripción"}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className={`pildora ${claseEstadoReporte[reporte.estado] ?? ""}`}>
                      {etiquetaEstado[reporte.estado] ?? reporte.estado}
                    </span>
                    <span className={`pildora ${claseNivel[reporte.nivel] ?? ""}`}>
                      {etiquetaNivel[reporte.nivel] ?? reporte.nivel}
                    </span>
                    <FechaCorta iso={reporte.createdAt} />
                  </div>
                  <p className="min-w-0 break-words text-xs text-[var(--color-texto-secundario)]">
                    {reporte.direccion ?? "Sin dirección"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}
