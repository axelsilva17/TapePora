"use client";

import { ArrowUp, Eye, EyeOff, LogIn, MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

// S9: opción de turno que devuelve GET /api/copiloto/turno (camelCase por ASP.NET).
type TurnoOpcion = { id: string; nombre: string; horaInicio: string; horaFin: string };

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
  const [mostrarClave, setMostrarClave] = useState(false);
  const clicsTitulo = useRef<number[]>([]);
  const temporizadorClics = useRef<number | undefined>(undefined);
  const router = useRouter();

  // S9: estado del paso de turno (soloOperadorCoe/Administrador, tras las credenciales).
  const [turnos, setTurnos] = useState<TurnoOpcion[] | null>(null);
  const [turnoSeleccionado, setTurnoSeleccionado] = useState<string | null>(null);
  const [guardandoTurno, setGuardandoTurno] = useState(false);

  // Al llegar el paso de turno: cargo las opciones y preselección (último elegido → reloj).
  // Si la lectura falla queda lista vacía = "entrar directo", igual que antes de existir el paso.
  useEffect(() => {
    if (!state?.requiereTurno) return;
    let vivo = true;
    fetch("/api/copiloto/turno", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("sin sesión"))))
      .then((d: { turnos?: TurnoOpcion[]; turnoActualId?: string | null; turnoElegidoId?: string | null }) => {
        if (!vivo) return;
        const lista = d.turnos ?? [];
        setTurnos(lista);
        setTurnoSeleccionado(d.turnoElegidoId ?? d.turnoActualId ?? lista[0]?.id ?? null);
      })
      .catch(() => { if (vivo) setTurnos([]); });
    return () => { vivo = false; };
  }, [state?.requiereTurno]);

  async function confirmarTurno() {
    if (!turnoSeleccionado) return;
    setGuardandoTurno(true);
    try {
      await fetch("/api/copiloto/turno", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ turnoId: turnoSeleccionado }),
        credentials: "include",
      });
    } catch {
      // fallback S9: aunque falle el guardado se entra; el backend resuelve el turno por reloj
    }
    router.push("/");
  }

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
          <h1 className="tp-login-titulo"><button type="button" className="tp-titulo-boton" onClick={registrarClicTitulo}>Entrar a TapePora</button></h1>
          <p className="tp-login-sub">Elegí tu rol para ingresar. Solo los vecinos pueden crear una cuenta nueva.</p>
          {!administradorVisible && (
            <p className="tp-login-sub tp-login-pista-admin">
              <ArrowUp size={13} strokeWidth={2.5} aria-hidden="true" />
              <span>Tocá <strong>5 veces</strong> el título <strong>“Entrar a TapePora”</strong> para mostrar el usuario Administrador.</span>
            </p>
          )}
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

  if (state?.requiereTurno) {
    return (
      <div className="tp-tarjeta tp-login-tarjeta">
        <div className="tp-login-header">
          <h1 className="tp-login-titulo">¿En qué turno entras?</h1>
          <p className="tp-login-sub">Elegí tu turno para arrancar. La próxima vez queda recordado.</p>
        </div>

        {turnos === null ? (
          <p className="tp-login-sub">Cargando turnos…</p>
        ) : turnos.length === 0 ? (
          <>
            <p className="tp-error-general" role="alert">No se pudieron cargar los turnos.</p>
            <div className="tp-acciones">
              <button type="button" onClick={() => router.push("/")} className="tp-boton tp-boton-primario tp-boton-ancho">Entrar</button>
            </div>
          </>
        ) : (
          <>
            <fieldset className="tp-grupo-roles">
              <legend className="tp-legenda">Turno</legend>
              {turnos.map((t) => {
                const seleccionado = turnoSeleccionado === t.id;
                return (
                  <label key={t.id} className={seleccionado ? "tp-opcion-rol tp-opcion-rol-seleccionada" : "tp-opcion-rol"}>
                    <input type="radio" name="turno" value={t.id} checked={seleccionado} onChange={() => setTurnoSeleccionado(t.id)} className="tp-opcion-rol-radio" />
                    <span className="tp-opcion-rol-contenido">
                      <span className="tp-opcion-rol-titulo">{t.nombre}</span>
                      <span className="tp-opcion-rol-descripcion">{t.horaInicio} a {t.horaFin}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <div className="tp-acciones">
              <button type="button" onClick={confirmarTurno} disabled={!turnoSeleccionado || guardandoTurno} className="tp-boton tp-boton-primario tp-boton-ancho">
                {guardandoTurno ? "Ingresando…" : "Entrar al COE"}
              </button>
            </div>
          </>
        )}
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
        <div className="relative">
          <input id="clave" name="clave" type={mostrarClave ? "text" : "password"} autoComplete="current-password" className="tp-campo-control" style={{ width: "100%", paddingRight: "2.75rem", boxSizing: "border-box" }} aria-invalid={Boolean(state?.fieldErrors?.clave)} aria-describedby={state?.fieldErrors?.clave ? "error-clave" : undefined} />
          <button
            type="button"
            onClick={() => setMostrarClave((visible) => !visible)}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[var(--radio-item)] text-[var(--color-texto-secundario)] transition-colors hover:text-[var(--color-texto-principal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-primario)]"
            aria-label={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={mostrarClave}
            title={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {mostrarClave ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          </button>
        </div>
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
