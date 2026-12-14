"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { mostrarAviso } from "@/lib/avisoFlotante";

interface CuadrillaDto {
  id: string;
  nombre: string;
  activa: boolean;
}

export function AsignarCuadrilla({
  tareaId,
  cuadrillaIdActual,
  cuadrillas,
}: {
  tareaId: string;
  cuadrillaIdActual: string | null;
  cuadrillas: CuadrillaDto[];
}) {
  const router = useRouter();
  const [cuadrillaId, setCuadrillaId] = useState(cuadrillaIdActual ?? "");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "exito" | "error"; texto: string } | null>(null);

  const activas = cuadrillas.filter((c) => c.activa);

  async function reasignar() {
    if (!cuadrillaId || guardando) return;
    setGuardando(true);
    setMensaje(null);
    try {
      const respuesta = await fetch(`/api/tareas/${tareaId}/asignar`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cuadrillaId }),
        credentials: "include",
      });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      setMensaje({ tipo: "exito", texto: "La cuadrilla fue asignada correctamente." });
      mostrarAviso("Cuadrilla asignada");
      router.refresh();
    } catch {
      setMensaje({ tipo: "error", texto: "No se pudo asignar la cuadrilla. Intentá nuevamente." });
      mostrarAviso("No se pudo asignar la cuadrilla", "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-3">
      {activas.length === 0 ? (
        <p className="text-sm text-slate-500">No hay cuadrillas activas disponibles.</p>
      ) : (
        <div>
          <label htmlFor="cuadrilla" className="block text-sm font-medium">
            Cuadrilla
          </label>
          <select
            id="cuadrilla"
            value={cuadrillaId}
            onChange={(e) => setCuadrillaId(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <option value="">Seleccioná una cuadrilla</option>
            {activas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      {mensaje && (
        <p
          role="alert"
          className={`rounded-md px-3 py-2 text-sm ${mensaje.tipo === "exito" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
        >
          {mensaje.texto}
        </p>
      )}

      <button
        type="button"
        onClick={reasignar}
        disabled={!cuadrillaId || guardando}
        className="tp-boton tp-boton-primario"
      >
        {guardando ? "Guardando…" : cuadrillaIdActual ? "Reasignar cuadrilla" : "Asignar cuadrilla"}
      </button>
    </div>
  );
}
