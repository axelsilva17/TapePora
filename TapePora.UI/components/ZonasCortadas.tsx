"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { mostrarAviso } from "@/lib/avisoFlotante";
import { EsqueletoLista } from "@/components/Esqueleto";
import { EstadoVacio } from "@/components/EstadoVacio";

interface ZonaCortada {
  id: string;
  descripcion: string;
  direccion: string | null;
  lat: number;
  lng: number;
  estado: string; // "Vigente" | "Levantado"
  idUsuarios: string;
  creadorNombreUsuario: string | null;
  idUsuariosLevantadoPor: string | null;
  levantadoPorNombreUsuario: string | null;
  levantadoEn: string | null;
  createdAt: string;
}

function formatearFecha(iso: string | null): string {
  if (!iso) return "-";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "-";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatearFechaCompleta(iso: string | null): string {
  if (!iso) return "Sin fecha";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return fecha.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function etiquetaEstado(estado: string): string {
  return estado === "Levantado" ? "Levantada" : "Vigente";
}

export default function ZonasCortadas() {
  const [zonas, setZonas] = useState<ZonaCortada[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [idLevantando, setIdLevantando] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);

    fetch("/api/zonas", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<ZonaCortada[]>) : Promise.reject(new Error(String(r.status)))))
      .then((lista) => { if (activo) setZonas(lista); })
      .catch(() => { if (activo) { setZonas([]); setError("No se pudieron cargar las zonas cortadas. Intentá nuevamente."); } })
      .finally(() => { if (activo) setCargando(false); });

    return () => { activo = false; };
  }, [intento]);

  async function manejarLevantar(zona: ZonaCortada) {
    if (!window.confirm("¿Marcar esta zona como levantada?")) return;
    setIdLevantando(zona.id);
    setErrorAccion(null);
    try {
      const respuesta = await fetch(`/api/zonas/${zona.id}/levantar`, { method: "PATCH", headers: { "content-type": "application/json" }, body: "{}", credentials: "include" });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      const actualizada = (await respuesta.json()) as ZonaCortada;
      setZonas((actuales) => actuales.map((item) => (item.id === zona.id ? actualizada : item)));
      mostrarAviso("Zona levantada: la calle vuelve a estar habilitada");
    } catch {
      setErrorAccion("No se pudo levantar la zona. Intentá de nuevo.");
      mostrarAviso("No se pudo levantar la zona", "error");
    } finally { setIdLevantando(null); }
  }

  return (
    <section className="space-y-5">
      <div className="rounded-lg border border-[var(--color-menta)] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Zonas registradas</h2>
          <Link href="/reportes" className="rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100">Crear desde un reporte</Link>
        </div>

        <div className="mt-3">
          {cargando ? (
            <EsqueletoLista filas={3} etiqueta="Cargando zonas cortadas" />
          ) : error ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm">
              <p className="font-medium">No se pudo cargar el listado</p>
              <p className="mt-1 text-slate-600">{error}</p>
              <button type="button" onClick={() => setIntento((v) => v + 1)} className="mt-3 rounded-md border border-[var(--color-menta)] px-3 py-1 hover:bg-slate-100">Reintentar</button>
            </div>
          ) : zonas.length === 0 ? (
            <EstadoVacio
              titulo="No hay calles cortadas"
              texto="Cuando el COE confirme un corte desde un reporte, la zona aparece acá y en el mapa."
            />
          ) : (
            <>
              {errorAccion && <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{errorAccion}</p>}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm" aria-label="Zonas cortadas registradas">
                  <thead className="border-b border-[var(--color-menta)] text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-3 py-2">Estado</th>
                      <th scope="col" className="px-3 py-2">Descripción</th>
                      <th scope="col" className="px-3 py-2">Dirección</th>
                      <th scope="col" className="px-3 py-2">Creada</th>
                      <th scope="col" className="px-3 py-2">Levantada</th>
                      <th scope="col" className="px-3 py-2">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {zonas.map((zona) => {
                      const vigente = etiquetaEstado(zona.estado) === "Vigente";
                      const levantando = idLevantando === zona.id;
                      return (
                        <tr key={zona.id}>
                          <td className="px-3 py-3">
                            <span className={`pildora ${vigente ? "alerta" : ""}`}>
                              {etiquetaEstado(zona.estado)}
                            </span>
                          </td>
                          <td className="px-3 py-3">{zona.descripcion}</td>
                          <td className="px-3 py-3">{zona.direccion?.trim() || "Sin dirección"}</td>
                          <td className="px-3 py-3">
                            <div className="flex flex-col">
                              <span title={formatearFechaCompleta(zona.createdAt)}>{formatearFecha(zona.createdAt)}</span>
                              {zona.creadorNombreUsuario && <span className="text-xs text-slate-500">por {zona.creadorNombreUsuario}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {zona.levantadoEn ? (
                              <div className="flex flex-col">
                                <span title={formatearFechaCompleta(zona.levantadoEn)}>{formatearFecha(zona.levantadoEn)}</span>
                                {zona.levantadoPorNombreUsuario && <span className="text-xs text-slate-500">por {zona.levantadoPorNombreUsuario}</span>}
                              </div>
                            ) : "-"}
                          </td>
                          <td className="px-3 py-3">
                            {vigente ? (
                              <button type="button" disabled={levantando} onClick={() => manejarLevantar(zona)} className="rounded-md border border-[var(--color-menta)] px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-60">
                                {levantando ? "Levantando..." : "Levantar"}
                              </button>
                            ) : "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <p className="font-medium">Información orientativa, no de emergencia</p>
        <p className="mt-1">La información es reportada por vecinos y clasificada por una inteligencia artificial. TapePoraApp no reemplaza a Defensa Civil.</p>
      </div>
    </section>
  );
}
