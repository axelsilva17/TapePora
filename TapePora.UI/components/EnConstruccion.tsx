"use client";

import { usePathname } from "next/navigation";

type Seccion = { etiqueta: string; ruta: string; descripcion: string };

const secciones: Seccion[] = [
  { etiqueta: "Centro de operaciones", ruta: "/", descripcion: "Central de coordinación de la respuesta ante temporales." },
  { etiqueta: "Reportes", ruta: "/reportes", descripcion: "Reportes guardados en el servidor, con foto y clasificación por IA." },
  { etiqueta: "Zonas cortadas", ruta: "/zonas-cortadas", descripcion: "Zonas oficiales confirmadas por el COE." },
  { etiqueta: "Tareas y cuadrillas", ruta: "/tareas", descripcion: "Tareas guardadas con estado, cuadrilla e historial." },
  { etiqueta: "Gestión de Usuarios", ruta: "/usuarios", descripcion: "Usuarios guardados en el servidor." },
  { etiqueta: "Nuevo reporte", ruta: "/nuevo-reporte", descripcion: "Carga de un reporte enviado por un vecino." },
];

const seccionPerfil: Seccion = { etiqueta: "Mi perfil", ruta: "/mi-perfil", descripcion: "Datos de tu sesión y accesos según tu rol." };

function obtenerSeccionPorRuta(pathname: string): Seccion {
  if (pathname === "/mi-perfil" || pathname === "/cuadrilla/mi-perfil") return seccionPerfil;
  const encontrada = secciones.find((s) => (s.ruta === "/" ? pathname === "/" : pathname === s.ruta || pathname.startsWith(`${s.ruta}/`)));
  return encontrada ?? secciones[0];
}

export default function EnConstruccion() {
  const pathname = usePathname();
  const seccion = obtenerSeccionPorRuta(pathname);

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{seccion.etiqueta}</h1>
        <p className="text-sm text-slate-600">{seccion.descripcion}</p>
      </header>
      <div className="rounded-lg border border-[var(--color-menta)] bg-white p-8 text-center text-sm text-slate-600">
        <p>Esta pantalla todavía no está disponible. El módulo se habilita en una próxima etapa.</p>
      </div>
    </section>
  );
}
