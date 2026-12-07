import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import OrdenVisita from "@/components/OrdenVisita";
import TareasLista, { type TareaDto } from "@/components/TareasLista";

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
        <Link href="/tareas/nueva" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          + Crear tarea
        </Link>
      </div>

      {error ? (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : tareas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="font-medium">No hay tareas registradas</p>
          <p className="mt-1 text-sm text-slate-500">Cuando se asigne una tarea desde un reporte, aparecerá en este listado.</p>
        </div>
      ) : (
        <TareasLista tareas={tareas} />
      )}

      <OrdenVisita />
    </section>
  );
}
