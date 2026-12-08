import { redirect } from "next/navigation";

import MiPerfil from "@/components/MiPerfil";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function MiPerfilPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");

  return <MiPerfil />;
}
