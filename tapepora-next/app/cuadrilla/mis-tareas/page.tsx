import { redirect } from "next/navigation";

import MisTareas from "@/components/MisTareas";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function MisTareasPage() {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");
  return <MisTareas />;
}
