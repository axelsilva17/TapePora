"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { registrar, type AuthFormState } from "@/app/actions/auth";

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

const inputClass =
  "mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2";

export function RegistroForm() {
  const [state, action, pending]: [AuthFormState, (payload: FormData) => void, boolean] = useActionState(registrar, undefined);

  return (
    <form action={action} className="mx-auto w-full max-w-md space-y-4 rounded-lg border border-[var(--color-menta)] bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Crear cuenta</h1>

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="nombre" className="block text-sm font-medium">
          Nombre
        </label>
        <input id="nombre" name="nombre" type="text" autoComplete="given-name" className={inputClass} />
        <Errores mensajes={state?.fieldErrors?.nombre} />
      </div>

      <div>
        <label htmlFor="apellido" className="block text-sm font-medium">
          Apellido
        </label>
        <input id="apellido" name="apellido" type="text" autoComplete="family-name" className={inputClass} />
        <Errores mensajes={state?.fieldErrors?.apellido} />
      </div>

      <div>
        <label htmlFor="nombreUsuario" className="block text-sm font-medium">
          Nombre de usuario
        </label>
        <input id="nombreUsuario" name="nombreUsuario" type="text" autoComplete="username" className={inputClass} />
        <Errores mensajes={state?.fieldErrors?.nombreUsuario} />
      </div>

      <div>
        <label htmlFor="clave" className="block text-sm font-medium">
          Contraseña
        </label>
        <input id="clave" name="clave" type="password" autoComplete="new-password" className={inputClass} />
        <Errores mensajes={state?.fieldErrors?.clave} />
      </div>

      <button type="submit" disabled={pending} className="tp-boton tp-boton-primario tp-boton-ancho">
        {pending ? "Creando…" : "Registrarme"}
      </button>

      <Link href="/login" className="tp-boton tp-boton-secundario tp-boton-ancho">
        <span className="tp-boton-icono" aria-hidden="true"><ArrowLeft size={14} aria-hidden="true" /></span>
        <span>Volver al login</span>
      </Link>
    </form>
  );
}
