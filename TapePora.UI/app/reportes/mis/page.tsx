import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import type { Reporte } from "@/lib/types";
import MisReportesLista from "@/components/MisReportesLista";
import { EstadoVacio } from "@/components/EstadoVacio";

export const dynamic = "force-dynamic";

// Esta pantalla es del vecino: cada rol vuelve a su inicio si entra acá por error.
const rutaInicioPorRol: Record<string, string> = {
  OperadorCoe: "/",
  Administrador: "/admin",
  Cuadrilla: "/cuadrilla/mis-tareas",
};

export default async function MisReportesPage() {
  const session = await apiGet<{ id: string; rol?: string }>("/autenticacion/me");
  if (session === null) redirect("/login");
  if (session.rol && session.rol !== "Persona") redirect(rutaInicioPorRol[session.rol] ?? "/");

  let reportes: Reporte[] = [];
  let error: string | null = null;

  try {
    reportes = (await apiGet<Reporte[]>("/reportes/mios")) ?? [];
  } catch (err) {
    if (err instanceof ErrorApi && err.status === 401) redirect("/login");
    error = "No se pudieron cargar tus reportes.";
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mis reportes</h1>
        <p className="text-sm text-slate-600">Seguimiento de los reportes que enviaste.</p>
      </header>

      {error ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">No se pudieron cargar tus reportes</p><p>{error}</p>
        </div>
      ) : reportes.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hiciste reportes"
          texto="Si ves una calle inundada, avisá con una foto. Acá vas a poder seguir qué pasa con tu reporte."
          accion={{ texto: "Hacer un reporte", href: "/nuevo-reporte" }}
        />
      ) : (
        <MisReportesLista reportes={reportes} />
      )}

      <Link href="/nuevo-reporte" className="tp-boton tp-boton-primario">Nuevo reporte</Link>
    </section>
  );
}
