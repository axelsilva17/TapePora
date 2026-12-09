import Link from "next/link";
import type { ReactNode } from "react";

import PanelAdmin from "@/components/PanelAdmin";
import type { ResumenEstadisticas } from "@/components/PanelAdmin";
import { apiGet, ErrorApi } from "@/lib/api";

export const dynamic = "force-dynamic";

const formateadorFecha = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
});

function MensajeAcceso({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-md bg-amber-50 px-4 py-3 text-amber-800">
      <p>{children}</p>
      <Link className="mt-2 inline-block font-semibold underline" href="/">
        Volver al inicio
      </Link>
    </div>
  );
}

export default async function AdminPage() {
  let resumen: ResumenEstadisticas | null = null;

  try {
    resumen = await apiGet<ResumenEstadisticas>("/estadisticas/resumen");
  } catch (error) {
    // 401/403: el backend ya restringió el resumen a administradores
    if (error instanceof ErrorApi && (error.status === 401 || error.status === 403)) {
      return <MensajeAcceso>No tenés permiso para ver el panel.</MensajeAcceso>;
    }
    return <MensajeAcceso>No se pudo conectar con la API. Probá de nuevo en unos segundos.</MensajeAcceso>;
  }

  // apiGet devuelve null en 401: sin sesión válida tampoco hay permiso
  if (resumen === null) {
    return <MensajeAcceso>No tenés permiso para ver el panel.</MensajeAcceso>;
  }

  const generadoEn = formateadorFecha.format(new Date(resumen.generadoEn));

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Panel de administración</h1>
        <p className="text-sm text-[var(--color-texto-secundario)]">Datos actualizados al {generadoEn}</p>
      </header>
      <PanelAdmin resumen={resumen} />
    </section>
  );
}
