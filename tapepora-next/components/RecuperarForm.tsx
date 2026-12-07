"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export function RecuperarForm() {
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(evento: FormEvent<HTMLFormElement>) { evento.preventDefault(); setCargando(true); setError(null); setMensaje(null); setResetUrl(null); try { const r = await fetch("/api/autenticacion/forgot-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nombreUsuario }) }); const datos = await r.json().catch(() => null); if (!r.ok) { setError("No se pudo procesar la solicitud."); return; } setMensaje(datos?.mensaje ?? "Si la cuenta existe, se enviaron instrucciones."); if (datos?.resetUrl) setResetUrl(datos.resetUrl); } catch { setError("No se pudo conectar."); } finally { setCargando(false); } }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Recuperar contraseña</h1>
      <p className="text-sm text-slate-600">Ingresá tu usuario. Si existe, te damos un enlace de recuperación.</p>
      <div><label htmlFor="nombreUsuario" className="block text-sm font-medium">Usuario</label><input id="nombreUsuario" value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
      <button type="submit" disabled={cargando} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60">{cargando ? "Procesando…" : "Recuperar"}</button>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      {mensaje && <p className="text-sm text-slate-600" role="status">{mensaje}</p>}
      {resetUrl && <p className="rounded-md bg-slate-50 p-3 text-xs"><a href={resetUrl} className="underline">Ir a restablecer contraseña</a><span className="block break-all text-slate-500">{resetUrl}</span></p>}
      <p className="text-center text-sm"><Link href="/login" className="underline">Volver al inicio</Link></p>
    </form>
  );
}
