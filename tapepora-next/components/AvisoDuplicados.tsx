"use client";

import { useEffect, useState } from "react";

function numeroReporte(numero?: number | null): string { const v = typeof numero === "number" && numero > 0 ? numero : 0; return `R-${v.toString().padStart(3, "0")}`; }

interface ReporteDuplicado { id: string; numero?: number | null; [key: string]: unknown }
interface GrupoDuplicados { reportes: ReporteDuplicado[]; lat: number; lng: number; desde: string; hasta: string; mensaje: string }

/** Aviso del copiloto: posibles reportes duplicados. Solo avisa; el operador decide. */
export function AvisoDuplicados() {
  const [grupos, setGrupos] = useState<GrupoDuplicados[]>([]);

  useEffect(() => {
    let activo = true;
    fetch("/api/copiloto/duplicados", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error()))).then((lista: unknown) => { if (activo) setGrupos(Array.isArray(lista) ? (lista as GrupoDuplicados[]) : []); })
      .catch(() => { if (activo) setGrupos([]); });
    return () => { activo = false; };
  }, []);

  if (grupos.length === 0) return null;

  const hora = (fecha: string) => new Date(fecha).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

  return (
    <aside className="my-4 space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <p className="font-semibold">Tiky: posibles reportes duplicados</p>
      <ul className="list-disc space-y-1 pl-5">
        {grupos.map((grupo) => (
          <li key={grupo.reportes[0]?.id ?? `${grupo.lat}-${grupo.lng}`}>
            <strong>{grupo.mensaje}</strong>{" "}
            ({(grupo.reportes ?? []).map((r) => numeroReporte(r.numero)).join(", ")}) · entre las {hora(grupo.desde)} y las {hora(grupo.hasta)}
          </li>
        ))}
      </ul>
      <p className="text-xs text-amber-800">Es una sugerencia: revisalos antes de crear tareas.</p>
    </aside>
  );
}
