import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import OrdenVisita from "@/components/OrdenVisita";
import TareasLista, { type TareaDto } from "@/components/TareasLista";
import { EstadoVacio } from "@/components/EstadoVacio";

export const dynamic = "force-dynamic";

export default async function TareasPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  let tareas: TareaDto[] = [];
  let error: string | null = null;

  try {
    tareas = (await apiGet<TareaDto[]>("/tareas")) ?? [];
  } catch (err) {
    if (err instanceof ErrorApi && err.status === 401) redirect("/login");
    error = "No se pudieron cargar las tareas. Intentá nuevamente.";
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Tareas y cuadrillas</h1>
          <p className="text-sm text-slate-600">Tareas guardadas, su estado y la cuadrilla asignada.</p>
        </header>
        <Link href="/tareas/nueva" className="tp-boton tp-boton-primario">
          + Crear tarea
        </Link>
      </div>

      {error ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : tareas.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay tareas"
          texto="Las tareas se crean desde un reporte. Abrí uno, revisalo y asignale una cuadrilla."
          accion={{ texto: "Ir a Reportes", href: "/reportes" }}
        />
      ) : (
        <TareasLista tareas={tareas} />
      )}

      <OrdenVisita />
    </section>
  );
}
