"use client";

import { useActionState, useState } from "react";

import { login, type AuthFormState } from "@/app/actions/auth";
import type { Rol } from "@/lib/types";

const ROLES: { value: Rol; label: string }[] = [
  { value: "Persona", label: "Vecino" },
  { value: "OperadorCoe", label: "COE" },
  { value: "Cuadrilla", label: "Cuadrilla" },
  { value: "Administrador", label: "Administrador" },
];

function Errores({ mensajes }: { mensajes?: string[] }) {
  if (!mensajes || mensajes.length === 0) return null;
  return (
    <div role="alert" className="mt-1 text-sm text-red-700">
      {mensajes.map((m, i) => (
        <p key={i}>{m}</p>
      ))}
    </div>
  );
}

export function LoginForm() {
  const [state, action, pending]: [AuthFormState, (payload: FormData) => void, boolean] = useActionState(login, undefined);
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);
  const [rolElegido, setRolElegido] = useState<Rol | null>(null);

  function confirmarRol() { if (!rolSeleccionado) return; setRolElegido(rolSeleccionado); }
  function volverAElegirRol() { setRolElegido(null); setRolSeleccionado(null); }

  if (!rolElegido) {
    return (
      <div className="mx-auto max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Iniciar sesión</h1>
        <p className="text-sm text-slate-600">Elegí tu rol para continuar.</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Rol">
          {ROLES.map((r) => (
            <button key={r.value} type="button" aria-pressed={rolSeleccionado === r.value} onClick={() => setRolSeleccionado(r.value)} className={`rounded-md border px-3 py-2 text-sm ${rolSeleccionado === r.value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 hover:bg-slate-100"}`}>
              {r.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={confirmarRol} disabled={!rolSeleccionado} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60">Continuar</button>
      </div>
    );
  }

  return (
    <form action={action} className="mx-auto max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Iniciar sesión</h1>

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="nombreUsuario" className="block text-sm font-medium">
          Nombre de usuario
        </label>
        <input
          id="nombreUsuario"
          name="nombreUsuario"
          type="text"
          autoComplete="username"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-invalid={Boolean(state?.fieldErrors?.nombreUsuario)}
        />
        <Errores mensajes={state?.fieldErrors?.nombreUsuario} />
      </div>

      <div>
        <label htmlFor="clave" className="block text-sm font-medium">
          Contraseña
        </label>
        <input
          id="clave"
          name="clave"
          type="password"
          autoComplete="current-password"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-invalid={Boolean(state?.fieldErrors?.clave)}
        />
        <Errores mensajes={state?.fieldErrors?.clave} />
      </div>

      <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <p><span className="text-slate-500">Rol elegido:</span> {ROLES.find((r) => r.value === rolElegido)?.label}</p>
        <input type="hidden" name="rol" value={rolElegido} />
        <button type="button" onClick={volverAElegirRol} className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100">Volver a elegir rol</button>
      </div>

      <button type="submit" disabled={pending} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60">
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
