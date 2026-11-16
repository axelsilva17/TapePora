/** Datos compartidos. */

export type EstadoTareaDemo = "Libre" | "En camino" | "Resuelto";

export type TareaDemo = {
  id: string;
  descripcion: string;
  ubicacion: string;
  cuadrilla: string | null;
  estado: EstadoTareaDemo;
  origen: string;
  /** "14:38" o "Sin asignar". */
  asignadaA: string;
  /** Hora del último avance, o "Sin avance". */
  avance: string;
  instrucciones: string;
  /** "C-003" cuando la tarea tiene un corte vigente asociado. */
  corte: string | null;
  /** Quién asignó la tarea desde el COE. */
  asignadaPor?: string;
  /** Hora en la que la cuadrilla informó que estaba en camino. */
  enCamino?: string;
  /** Hora en la que la cuadrilla informó el trabajo como resuelto. */
  finalizada?: string;
};

const INSTRUCCIONES_GENERALES =
  "Verificar el nivel del agua y despejar residuos de los desagües si es seguro. Mantener el corte C-003 y comunicar el resultado al COE.";

export const tareasDemo: TareaDemo[] = [
  {
    id: "T-012",
    descripcion: "Verificar anegamiento y despejar la esquina",
    ubicacion: "Av. Independencia y Chacabuco",
    cuadrilla: "Cuadrilla 2",
    estado: "En camino",
    origen: "R-024",
    asignadaA: "14:38",
    avance: "14:42",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: "C-003",
    asignadaPor: "Lucía Fernández",
    enCamino: "14:42",
    finalizada: "15:10",
  },
  {
    id: "T-010",
    descripcion: "Revisar desagüe en Belgrano",
    ubicacion: "Belgrano 1400",
    cuadrilla: "Cuadrilla 1",
    estado: "En camino",
    origen: "Manual",
    asignadaA: "14:20",
    avance: "14:39",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
  {
    id: "T-011",
    descripcion: "Despejar ramas en Av. Armenia",
    ubicacion: "Av. Armenia 2100",
    cuadrilla: "Cuadrilla 3",
    estado: "Libre",
    origen: "Manual",
    asignadaA: "14:22",
    avance: "Sin avance",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
  {
    id: "T-009",
    descripcion: "Verificar anegamiento en Mendoza",
    ubicacion: "Mendoza 1200",
    cuadrilla: null,
    estado: "Libre",
    origen: "Manual",
    asignadaA: "Sin asignar",
    avance: "Sin avance",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
  {
    id: "T-008",
    descripcion: "Revisar cordón en Teniente Ibáñez",
    ubicacion: "Av. Teniente Ibáñez 840",
    cuadrilla: null,
    estado: "Libre",
    origen: "Manual",
    asignadaA: "Sin asignar",
    avance: "Sin avance",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
  {
    id: "T-007",
    descripcion: "Verificar sumidero en San Martín",
    ubicacion: "San Martín 1500",
    cuadrilla: null,
    estado: "Libre",
    origen: "Manual",
    asignadaA: "Sin asignar",
    avance: "Sin avance",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
  {
    id: "T-006",
    descripcion: "Retirar residuos del desagüe",
    ubicacion: "Chacabuco 960",
    cuadrilla: "Cuadrilla 2",
    estado: "Resuelto",
    origen: "Manual",
    asignadaA: "13:05",
    avance: "13:22",
    instrucciones: "Retirar residuos y confirmar el estado del desagüe.",
    corte: null,
    asignadaPor: "Lucía Fernández",
    enCamino: "13:35",
    finalizada: "13:50",
  },
  {
    id: "T-005",
    descripcion: "Limpiar alcantarilla en La Rioja",
    ubicacion: "La Rioja 800",
    cuadrilla: "Cuadrilla 1",
    estado: "Resuelto",
    origen: "Manual",
    asignadaA: "12:40",
    avance: "12:58",
    instrucciones: INSTRUCCIONES_GENERALES,
    corte: null,
  },
];

export const cuadrillasDemo = [
  {
    id: "Cuadrilla 1",
    responsable: "Ana Benítez",
    tarea: "T-010",
    ubicacion: "Belgrano 1400",
    estado: "En camino",
  },
  {
    id: "Cuadrilla 2",
    responsable: "Marcos Sosa",
    tarea: "T-012",
    ubicacion: "Av. Independencia y Chacabuco",
    estado: "En camino",
  },
  {
    id: "Cuadrilla 3",
    responsable: "Elena Duarte",
    tarea: "T-011",
    ubicacion: "Av. Armenia 2100",
    estado: "Libre",
  },
] as const;

export const reporteDemo = {
  id: "R-024",
  direccion: "Av. Independencia y Chacabuco",
  nivel: "No se puede pasar" as const,
  fecha: "08 oct 2026",
  hora: "14:32",
  fuente:
    "IA · 08 oct 2026, 14:32. La propuesta de corrección no se guardó; se mantiene el estado publicado.",
  comentario:
    "“Hay agua acumulada en toda la esquina. No se distingue el cordón de la vereda.”",
};

export const corteDemo = {
  id: "C-003",
  estado: "Vigente",
  direccion: "Av. Independencia y Chacabuco",
  definido: "14:36",
};

export type NivelCallesDemo =
  | "Se puede pasar"
  | "Precaución"
  | "No se puede pasar";

export type ReporteSimulacionDemo = {
  id: string;
  direccion: string;
  comentario: string;
  /** Nivel en que la IA clasificó la foto. */
  nivel: NivelCallesDemo;
  /** Hora del reporte. */
  hora: string;
};

export const reportesSimulacionDemo: ReporteSimulacionDemo[] = [
  {
    id: "R-101",
    direccion: "Chacabuco 960",
    comentario:
      "Hay agua acumulada en toda la esquina. No se distingue el cordón de la vereda.",
    nivel: "No se puede pasar",
    hora: "14:32",
  },
  {
    id: "R-102",
    direccion: "Belgrano 1400",
    comentario:
      "El desagüe está tapado y el agua llega a media calzada.",
    nivel: "Precaución",
    hora: "14:35",
  },
  {
    id: "R-103",
    direccion: "Av. Armenia 2100",
    comentario:
      "Solo hay ramas caídas en la acera. La calzada está despejada.",
    nivel: "Se puede pasar",
    hora: "14:38",
  },
];

export type EstadoReporteCoeDemo =
  | "Pendiente de clasificar"
  | "Clasificado"
  | "Corregido por operador";

export type ReporteCoeDemo = {
  id: string;
  direccion: string;
  nivel: NivelCallesDemo;
  fecha: string;
  estado: EstadoReporteCoeDemo;
};

/** Estado visible del reporte para el COE (Mis reportes). */
export type EstadoReporteVecinoDemo =
  | "Pendiente"
  | "Clasificado";

export type MisReporteDemo = {
  id: string;
  foto: string;
  direccion: string;
  fecha: string;
  estado: EstadoReporteVecinoDemo;
  comentario: string;
  clasificacion: NivelCallesDemo;
  /** true = todavía no fue clasificado por el operador. */
  pendiente: boolean;
};

export const misReportesDemo: MisReporteDemo[] = [
  {
    id: "R-001",
    foto: "/recursos/figma/foto-reporte.png",
    direccion: "Av. San Martín 1500",
    fecha: "08 oct 2026 14:30",
    estado: "Pendiente",
    comentario: "Agua en esquina",
    clasificacion: "Precaución",
    pendiente: true,
  },
  {
    id: "R-002",
    foto: "/recursos/figma/foto-reporte.png",
    direccion: "Calle Jujuy 800",
    fecha: "07 oct 2026 20:15",
    estado: "Clasificado",
    comentario: "Caída de árboles",
    clasificacion: "No se puede pasar",
    pendiente: false,
  },
  {
    id: "R-003",
    foto: "/recursos/figma/foto-reporte.png",
    direccion: "Av. Corrientes 2300",
    fecha: "06 oct 2026 09:45",
    estado: "Clasificado",
    comentario: "Botella en vereda",
    clasificacion: "Se puede pasar",
    pendiente: false,
  },
  {
    id: "R-004",
    foto: "/recursos/figma/foto-reporte.png",
    direccion: "Av. Belgrano 200",
    fecha: "05 oct 2026 16:20",
    estado: "Pendiente",
    comentario: "Sumidero tapado",
    clasificacion: "Precaución",
    pendiente: true,
  },
  {
    id: "R-005",
    foto: "/recursos/figma/foto-reporte.png",
    direccion: "Calle Río Negro 500",
    fecha: "04 oct 2026 11:05",
    estado: "Clasificado",
    comentario: "Rama en la calzada",
    clasificacion: "Se puede pasar",
    pendiente: false,
  },
];

export const reportesCoeDemo: ReporteCoeDemo[] = [
  { id: "R-01", direccion: "Av. San Martín 1500", nivel: "Se puede pasar", fecha: "08 oct 2026", estado: "Pendiente de clasificar" },
  { id: "R-02", direccion: "Calle Jujuy 800", nivel: "Precaución", fecha: "07 oct 2026", estado: "Clasificado" },
  { id: "R-03", direccion: "Av. Corrientes 2300", nivel: "No se puede pasar", fecha: "06 oct 2026", estado: "Corregido por operador" },
  { id: "R-04", direccion: "Av. España 300", nivel: "Precaución", fecha: "05 oct 2026", estado: "Pendiente de clasificar" },
  { id: "R-05", direccion: "Av. Paraguay 1200", nivel: "Se puede pasar", fecha: "04 oct 2026", estado: "Clasificado" },
  { id: "R-06", direccion: "Av. Libertador 4500", nivel: "No se puede pasar", fecha: "03 oct 2026", estado: "Corregido por operador" },
  { id: "R-07", direccion: "Calle México 600", nivel: "Precaución", fecha: "02 oct 2026", estado: "Pendiente de clasificar" },
  { id: "R-08", direccion: "Av. Belgrano 200", nivel: "Se puede pasar", fecha: "01 oct 2026", estado: "Clasificado" },
  { id: "R-09", direccion: "Av. Jujuy 1000", nivel: "No se puede pasar", fecha: "30 sep 2026", estado: "Corregido por operador" },
  { id: "R-10", direccion: "Calle Río Negro 500", nivel: "Precaución", fecha: "29 sep 2026", estado: "Pendiente de clasificar" },
];
