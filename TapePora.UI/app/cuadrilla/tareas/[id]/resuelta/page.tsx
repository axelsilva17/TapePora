import { redirect } from "next/navigation";

import TareaResuelta from "@/components/TareaResuelta";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function TareaResueltaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");
  const { id } = await params;
  return <TareaResuelta id={id} />;
}
