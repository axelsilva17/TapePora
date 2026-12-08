"use client";

import { LogIn, MapPin } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";

import { login, type AuthFormState } from "@/app/actions/auth";
import type { Rol } from "@/lib/types";

const ROLES: { value: Rol; label: string }[] = [
  { value: "OperadorCoe", label: "COE" },
  { value: "Cuadrilla", label: "Cuadrilla" },
  { value: "Persona", label: "Vecino" },
];

const descripcionPorRol: Record<Rol, string> = {
  Persona: "Vecino: avisa cómo está su calle y consulta el estado de las calles.",
  OperadorCoe: "Operadora del COE: ve todo en un mapa y decide qué hacer.",
  Cuadrilla: "Responsable de cuadrilla: ve su tarea y marca el avance.",
  Administrador: "Administrador: gestiona usuarios y supervisa el sistema.",
};

function Errores({ id, mensajes }: { id: string; mensajes?: string[] }) {
  if (!mensajes || mensajes.length === 0) return null;
  return (
    <div id={id} role="alert" className="tp-error">
      {mensajes.map((m, i) => <p key={i}>{m}</p>)}
    </div>
  );
}

export function LoginForm() {
  const [state, action, pending]: [AuthFormState, (payload: FormData) => void, boolean] = useActionState(login, undefined);
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);
  const [rolElegido, setRolElegido] = useState<Rol | null>(null);
  const [administradorVisible, setAdministradorVisible] = useState(false);
  const clicsTitulo = useRef<number[]>([]);
  const temporizadorClics = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(temporizadorClics.current), []);

  const opcionesRol: { value: Rol; label: string }[] = [
    ...ROLES,
    ...(administradorVisible ? [{ value: "Administrador" as Rol, label: "Administrador" }] : []),
  ];

  function registrarClicTitulo() {
    window.clearTimeout(temporizadorClics.current);
    const ahora = Date.now();
    const recientes = clicsTitulo.current.filter((momento) => ahora - momento <= 3000);
    recientes.push(ahora);
    if (recientes.length >= 5 && !administradorVisible) { setAdministradorVisible(true); clicsTitulo.current = []; return; }
    clicsTitulo.current = recientes;
    temporizadorClics.current = window.setTimeout(() => { clicsTitulo.current = []; }, 3000);
  }

  function confirmarRol() { if (!rolSeleccionado) return; setRolElegido(rolSeleccionado); }
  function volverAElegirRol() { setRolElegido(null); setRolSeleccionado(null); }

  if (!rolElegido) {
    return (
      <div className="tp-tarjeta tp-login-tarjeta">
        <div className="tp-login-header">
          <h1 className="tp-login-titulo"><button type="button" className="tp-titulo-boton" onClick={registrarClicTitulo}>Entrar a TapePoraApp</button></h1>
          <p className="tp-login-sub">Elegí tu rol para ingresar. Solo los vecinos pueden crear una cuenta nueva.</p>
        </div>

        <fieldset className="tp-grupo-roles">
          <legend className="tp-legenda">Rol</legend>
          {opcionesRol.map((r) => {
            const seleccionado = rolSeleccionado === r.value;
            return (
              <label key={r.value} className={seleccionado ? "tp-opcion-rol tp-opcion-rol-seleccionada" : "tp-opcion-rol"}>
                <input type="radio" name="rol" value={r.value} checked={seleccionado} onChange={() => setRolSeleccionado(r.value)} className="tp-opcion-rol-radio" />
                <span className="tp-opcion-rol-contenido">
                  <span className="tp-opcion-rol-titulo">{r.label}</span>
                  <span className="tp-opcion-rol-descripcion">{descripcionPorRol[r.value]}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="tp-acciones">
          <button type="button" onClick={confirmarRol} disabled={!rolSeleccionado} className="tp-boton tp-boton-primario tp-boton-ancho">Continuar</button>
          <Link href="/mapa" className="tp-boton tp-boton-secundario tp-boton-ancho"><span className="tp-boton-icono" aria-hidden="true"><MapPin size={14} /></span><span>Ver mapa como invitado</span></Link>
        </div>
      </div>
    );
  }

  const nombreRol = opcionesRol.find((opcion) => opcion.value === rolElegido)?.label ?? "";
  const esVecino = rolElegido === "Persona";
  const tituloAcceso = esVecino ? "Acceso de vecino" : `Acceso ${nombreRol}`;
  const bajadaAcceso = esVecino ? "Ingresá con tu cuenta para informar el estado de las calles." : `Ingresá con tu cuenta de ${nombreRol}.`;

  return (
    <form action={action} className="tp-tarjeta tp-login-tarjeta tp-login-form">
      <div className="tp-login-header"><h1 className="tp-login-titulo">{tituloAcceso}</h1><p className="tp-login-sub">{bajadaAcceso}</p></div>

      {state?.error && <p className="tp-error-general" role="alert">{state.error}</p>}

      <div className="tp-campo">
        <label htmlFor="nombreUsuario" className="tp-campo-etiqueta">Nombre de usuario</label>
        <input id="nombreUsuario" name="nombreUsuario" type="text" autoComplete="username" className="tp-campo-control" aria-invalid={Boolean(state?.fieldErrors?.nombreUsuario)} aria-describedby={state?.fieldErrors?.nombreUsuario ? "error-nombreUsuario" : undefined} />
        <Errores id="error-nombreUsuario" mensajes={state?.fieldErrors?.nombreUsuario} />
      </div>

      <div className="tp-campo">
        <label htmlFor="clave" className="tp-campo-etiqueta">Contraseña</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" className="tp-campo-control" aria-invalid={Boolean(state?.fieldErrors?.clave)} aria-describedby={state?.fieldErrors?.clave ? "error-clave" : undefined} />
        <Errores id="error-clave" mensajes={state?.fieldErrors?.clave} />
      </div>

      <div className="tp-rol-info">
        <p><span className="tp-campo-etiqueta">Rol elegido:</span> {nombreRol}</p>
        <input type="hidden" name="rol" value={rolElegido} />
        <button type="button" onClick={volverAElegirRol} className="tp-boton tp-boton-secundario">Volver a elegir rol</button>
      </div>

      <button type="submit" disabled={pending} className="tp-boton tp-boton-primario tp-boton-ancho"><span className="tp-boton-icono" aria-hidden="true"><LogIn size={14} aria-hidden="true" /></span><span>{pending ? "Ingresando." : "Ingresar"}</span></button>
    </form>
  );
}
