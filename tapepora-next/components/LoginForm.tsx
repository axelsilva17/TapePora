"use client";

import { useActionState } from "react";

import { login, type AuthFormState } from "@/app/actions/auth";

const ROLES = [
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

      <div>
        <label htmlFor="rol" className="block text-sm font-medium">
          Rol
        </label>
        <select id="rol" name="rol" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2" defaultValue="Persona">
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" disabled={pending} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60">
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
