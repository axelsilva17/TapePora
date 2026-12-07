import Link from "next/link";
import { redirect } from "next/navigation";

import { apiGet, ErrorApi } from "@/lib/api";
import OrdenVisita from "@/components/OrdenVisita";

export const dynamic = "force-dynamic";

type EstadoTareaApi = "Libre" | "EnCamino" | "Resuelto";

interface TareaDto {
  id: string;
  reporteId: string;
  reporteNumero: number | null;
  reporteEstado: string;
  descripcion: string;
  instrucciones: string | null;
  cuadrillaId: string | null;
  cuadrillaNombre: string | null;
  estado: EstadoTareaApi;
  idUsuarios: string | null;
  asignadaEn: string | null;
  createdAt: string;
  historial?: unknown[];
}

const estadoLabel: Record<EstadoTareaApi, string> = {
  Libre: "Sin iniciar",
  EnCamino: "En camino",
  Resuelto: "Resuelto",
};

function numeroReporte(numero: number | null | undefined): string {
  const valor = typeof numero === "number" && numero > 0 ? numero : 0;
  return `R-${valor.toString().padStart(3, "0")}`;
}

function formatearFecha(iso?: string): string {
  if (!iso) return "Fecha no disponible";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Fecha no disponible";
  return fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function pastilla(texto: string) {
  return <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{texto}</span>;
}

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
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : tareas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
          <p className="font-medium">No hay tareas registradas</p>
          <p className="mt-1 text-sm text-slate-500">Cuando se asigne una tarea desde un reporte, aparecerá en este listado.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Tarea</th>
                <th scope="col" className="px-4 py-3">Descripción</th>
                <th scope="col" className="px-4 py-3">Cuadrilla</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3">Creada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tareas.map((tarea) => (
                <tr key={tarea.id} className={`hover:bg-slate-50 ${tarea.estado === "Resuelto" ? "opacity-70" : ""}`}>
                  <td className="px-4 py-3">
                    <Link href={`/tareas/${tarea.id}`} className="font-medium hover:underline">
                      {numeroReporte(tarea.reporteNumero)}
                    </Link>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3">{tarea.descripcion || "Sin descripción"}</td>
                  <td className="px-4 py-3">{tarea.cuadrillaNombre ?? "Sin cuadrilla"}</td>
                  <td className="px-4 py-3">{pastilla(estadoLabel[tarea.estado] ?? tarea.estado)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatearFecha(tarea.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <OrdenVisita />

      <p className="text-xs text-slate-500">Paginación se migra en una próxima iteración. Orden de visita, sugerencias y guardado migrados.</p>
    </section>
  );
}
