"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

export function ResetPasswordForm() {
  const parametros = useSearchParams(); const router = useRouter();
  const [token] = useState(parametros.get("token") ?? ""); const [nueva, setNueva] = useState(""); const [confirmar, setConfirmar] = useState(""); const [mensaje, setMensaje] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); const [cargando, setCargando] = useState(false);

  async function onSubmit(evento: FormEvent<HTMLFormElement>) { evento.preventDefault(); setError(null); setMensaje(null); if (nueva.length < 6) { setError("La nueva contraseña debe tener al menos 6 caracteres."); return; } if (nueva !== confirmar) { setError("Las contraseñas no coinciden."); return; } if (!token) { setError("Falta token de recuperación."); return; } setCargando(true); try { const r = await fetch("/api/autenticacion/reset-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ resetToken: token, nuevaContrasena: nueva }) }); const datos = await r.json().catch(() => null); if (!r.ok) { setError(datos?.mensaje ?? "Token inválido, expirado o ya usado."); return; } setMensaje("Contraseña actualizada."); router.refresh(); } catch { setError("No se pudo conectar."); } finally { setCargando(false); } }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Restablecer contraseña</h1>
      <div><label htmlFor="nueva" className="block text-sm font-medium">Nueva contraseña</label><input id="nueva" type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} autoComplete="new-password" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
      <div><label htmlFor="confirmar" className="block text-sm font-medium">Confirmar</label><input id="confirmar" type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} autoComplete="new-password" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
      <button type="submit" disabled={cargando} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60">{cargando ? "Guardando…" : "Guardar contraseña"}</button>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      {mensaje && <p className="text-sm text-green-700" role="status">{mensaje} <Link href="/login" className="underline">Iniciar sesión</Link></p>}
    </form>
  );
}
