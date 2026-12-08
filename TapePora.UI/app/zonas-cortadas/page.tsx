import { redirect } from "next/navigation";

import ZonasCortadas from "@/components/ZonasCortadas";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ZonasCortadasPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Zonas cortadas</h1>
        <p className="text-sm text-slate-600">Zonas oficiales confirmadas por el COE. La creación de una zona se inicia desde un reporte.</p>
      </header>
      <ZonasCortadas />
    </section>
  );
}
