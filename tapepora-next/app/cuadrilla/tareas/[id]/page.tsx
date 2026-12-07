import { redirect } from "next/navigation";

import DetalleTarea from "@/components/DetalleTarea";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function DetalleTareaCuadrillaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await apiGet<{ id: string }>("/autenticacion/me");
  if (session === null) redirect("/login");
  const { id } = await params;
  return <DetalleTarea id={id} />;
}
