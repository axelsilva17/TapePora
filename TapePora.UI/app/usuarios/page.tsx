import { redirect } from "next/navigation";

import Usuarios from "@/components/Usuarios";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Gestión de Usuarios</h1>
      <Usuarios />
    </section>
  );
}
