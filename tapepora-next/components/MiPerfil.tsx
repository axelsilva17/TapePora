"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { useAutenticacion } from "@/components/ContextoAutenticacion";
import type { Rol } from "@/lib/types";

const ETIQUETAS_ROL: Record<Rol, string> = {
  Persona: "Vecino",
  OperadorCoe: "Operador COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administración",
};

type Enlace = { etiqueta: string; ruta: string };

const ENLACES_POR_ROL: Record<Rol, Enlace[]> = {
  Persona: [
    { etiqueta: "Nuevo reporte", ruta: "/nuevo-reporte" },
    { etiqueta: "Mapa", ruta: "/mapa" },
  ],
  OperadorCoe: [
    { etiqueta: "Reportes", ruta: "/reportes" },
    { etiqueta: "Tareas", ruta: "/tareas" },
  ],
  Administrador: [
    { etiqueta: "Usuarios", ruta: "/usuarios" },
    { etiqueta: "Reportes", ruta: "/reportes" },
  ],
  Cuadrilla: [{ etiqueta: "Mis tareas", ruta: "/cuadrilla/mis-tareas" }],
};

function AccesosRapidos({ rol }: { rol: Rol }) {
  return (
    <section className="space-y-2" aria-labelledby="perfil-accesos">
      <h3 className="text-sm font-semibold" id="perfil-accesos">Accesos de {ETIQUETAS_ROL[rol]}</h3>
      <div className="flex flex-col gap-2">
        {ENLACES_POR_ROL[rol].map((e) => (
          <Link key={e.ruta} href={e.ruta} className="rounded-md border border-slate-300 px-3 py-2 text-center text-sm hover:bg-slate-100">{e.etiqueta}</Link>
        ))}
      </div>
    </section>
  );
}

function PreferenciaLocal({ id, etiqueta, descripcion, activa, alCambiar }: { id: string; etiqueta: string; descripcion: string; activa: boolean; alCambiar: (v: boolean) => void }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <input id={id} type="checkbox" checked={activa} onChange={(e) => alCambiar(e.target.checked)} className="mt-1" />
      <label htmlFor={id}>
        <span className="block font-medium">{etiqueta}</span>
        <span className="block text-xs text-slate-500">{descripcion}</span>
      </label>
    </div>
  );
}

type PrefsNotificacion = {
  nuevosReportes: boolean;
  estadoReportes: boolean;
  tareasAsignadas: boolean;
  comunicadosCoe: boolean;
  resumenDiario: boolean;
};

const PREFS_NOTIFICACION_DEF: PrefsNotificacion = {
  nuevosReportes: false,
  estadoReportes: true,
  tareasAsignadas: true,
  comunicadosCoe: false,
  resumenDiario: false,
};

const OPCIONES_NOTIFICACION: { clave: keyof PrefsNotificacion; etiqueta: string; descripcion: string }[] = [
  { clave: "nuevosReportes", etiqueta: "Nuevos reportes", descripcion: "Avisos cuando entran reportes nuevos." },
  { clave: "estadoReportes", etiqueta: "Cambios de estado", descripcion: "Cuando tus reportes cambian de clasificación o avance." },
  { clave: "tareasAsignadas", etiqueta: "Tareas asignadas", descripcion: "Cuando se te asigna o actualiza una tarea." },
  { clave: "comunicadosCoe", etiqueta: "Comunicados del COE", descripcion: "Avisos generales del Centro de Operaciones." },
  { clave: "resumenDiario", etiqueta: "Resumen diario", descripcion: "Un panorama al día con lo más importante." },
];

const CLAVE_PREFS_NOTIFICACION = "tapepora.perfil.notificaciones";

function PreferenciasNotificaciones() {
  const [prefs, setPrefs] = useState<PrefsNotificacion>(PREFS_NOTIFICACION_DEF);

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(CLAVE_PREFS_NOTIFICACION);
      if (guardado) setPrefs({ ...PREFS_NOTIFICACION_DEF, ...(JSON.parse(guardado) as Partial<PrefsNotificacion>) });
    } catch { /* preferencia local; si falla se usan los valores por defecto */ }
  }, []);

  function cambiar(clave: keyof PrefsNotificacion, valor: boolean) {
    const nuevas = { ...prefs, [clave]: valor };
    setPrefs(nuevas);
    try { localStorage.setItem(CLAVE_PREFS_NOTIFICACION, JSON.stringify(nuevas)); } catch { /* sin persistencia local */ }
  }

  return (
    <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-notificaciones">
      <h3 className="text-sm font-semibold" id="perfil-notificaciones">Opciones de notificación</h3>
      <p className="text-xs text-slate-500">
        Tus elecciones se guardan en este dispositivo. Por ahora no se envían notificaciones reales; estas
        opciones quedan listas para cuando el backend las soporte.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {OPCIONES_NOTIFICACION.map((opcion) => (
          <PreferenciaLocal
            key={opcion.clave}
            id={`notif-${opcion.clave}`}
            etiqueta={opcion.etiqueta}
            descripcion={opcion.descripcion}
            activa={prefs[opcion.clave]}
            alCambiar={(valor) => cambiar(opcion.clave, valor)}
          />
        ))}
      </div>
    </section>
  );
}

function ContadorVecinos() {
  const [estado, setEstado] = useState<"cargando" | "listo" | "vacio" | "error">("cargando");
  const [cantidad, setCantidad] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    setEstado("cargando");
    fetch("/api/estadisticas/vecinos-registrados", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<number>) : Promise.reject(new Error(String(r.status)))))
      .then((valor) => { if (!activo) return; const total = typeof valor === "number" && Number.isFinite(valor) ? valor : 0; setCantidad(total); setEstado(total > 0 ? "listo" : "vacio"); setError(""); })
      .catch((fallo: unknown) => { if (!activo) return; setError(fallo instanceof Error && fallo.message.includes("403") ? "No tenés permiso para consultar el total." : "No se pudo cargar el total. Intentá de nuevo."); setEstado("error"); });
    return () => { activo = false; };
  }, []);

  return (
    <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-vecinos">
      <h3 className="text-sm font-semibold" id="perfil-vecinos">Vecinos registrados</h3>
      <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        {estado === "cargando" && <p role="status">Cargando el total de vecinos registrados...</p>}
        {estado === "error" && <p className="text-red-700" role="alert">{error}</p>}
        {estado === "vacio" && <p>No hay vecinos registrados.</p>}
        {estado === "listo" && <p><span className="mr-1 text-lg font-semibold">{cantidad}</span>{cantidad === 1 ? "vecino registrado" : "vecinos registrados"}</p>}
        <p className="mt-1 text-xs text-slate-500">Dato leído del servidor al abrir esta pantalla.</p>
      </div>
    </section>
  );
}

function PreferenciasCoe() {
  const [avisos, setAvisos] = useState(false);
  const [disponible, setDisponible] = useState(false);
  return (
    <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-preferencias-coe">
      <h3 className="text-sm font-semibold" id="perfil-preferencias-coe">Preferencias de trabajo</h3>
      <p className="text-xs text-slate-500">Estas opciones solo cambian esta pantalla; no se guardan en el servidor.</p>
      <PreferenciaLocal id="coe-avisos-reportes" etiqueta="Avisos de nuevos reportes" descripcion="Preferencia local, sin notificaciones reales." activa={avisos} alCambiar={setAvisos} />
      <PreferenciaLocal id="coe-disponibilidad" etiqueta="Disponible para tareas" descripcion="Preferencia local, sin cambios en el servidor." activa={disponible} alCambiar={setDisponible} />
    </section>
  );
}

function PreferenciasAdministrador() {
  const [resumen, setResumen] = useState(false);
  const [avisosUsuarios, setAvisosUsuarios] = useState(false);
  return (
    <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-preferencias-admin">
      <h3 className="text-sm font-semibold" id="perfil-preferencias-admin">Preferencias de administración</h3>
      <p className="text-xs text-slate-500">Estas opciones solo cambian esta pantalla; no se guardan en el servidor.</p>
      <PreferenciaLocal id="admin-resumen" etiqueta="Resumen de actividad" descripcion="Preferencia local, sin resúmenes reales." activa={resumen} alCambiar={setResumen} />
      <PreferenciaLocal id="admin-usuarios" etiqueta="Avisos de nuevos usuarios" descripcion="Preferencia local, sin notificaciones reales." activa={avisosUsuarios} alCambiar={setAvisosUsuarios} />
    </section>
  );
}

function VistaPersona({ nombreUsuario }: { nombreUsuario: string }) {
  const [nombreVisible, setNombreVisible] = useState("");
  const [nombreUsuarioLocal, setNombreUsuarioLocal] = useState(nombreUsuario);
  const [contrasena, setContrasena] = useState("");
  const [estadoLocal, setEstadoLocal] = useState("");

  const guardarLocal = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setEstadoLocal("Los cambios quedaron solo en esta pantalla. No se guardaron en el servidor."); };
  void contrasena;

  return (
    <div className="space-y-3">
      <AccesosRapidos rol="Persona" />
      <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-datos-persona">
        <h3 className="text-sm font-semibold" id="perfil-datos-persona">Datos de la cuenta</h3>
        <p className="text-xs text-slate-500">La sesión no incluye un nombre visible distinto del usuario de acceso.</p>
        <form className="space-y-3" onSubmit={guardarLocal}>
          <div><label htmlFor="perfil-nombre-visible" className="block text-sm font-medium">Nombre visible</label><input id="perfil-nombre-visible" value={nombreVisible} onChange={(e) => setNombreVisible(e.target.value)} placeholder="No disponible en la sesión" autoComplete="name" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
          <div><label htmlFor="perfil-usuario" className="block text-sm font-medium">Usuario</label><input id="perfil-usuario" value={nombreUsuarioLocal} onChange={(e) => setNombreUsuarioLocal(e.target.value)} autoComplete="username" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
          <div><label htmlFor="perfil-contrasena" className="block text-sm font-medium">Nueva contraseña</label><input id="perfil-contrasena" type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} placeholder="Sin cambios" autoComplete="new-password" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></div>
          <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Guardar (solo local)</button>
          {estadoLocal && <p className="text-xs text-slate-500" role="status">{estadoLocal}</p>}
        </form>
      </section>
    </div>
  );
}

function VistaCuadrilla() {
  const [disponible, setDisponible] = useState(false);
  return (
    <div className="space-y-3">
      <AccesosRapidos rol="Cuadrilla" />
      <section className="space-y-1 border-t border-slate-100 pt-3" aria-labelledby="perfil-cuadrilla">
        <h3 className="text-sm font-semibold" id="perfil-cuadrilla">Datos de la cuadrilla</h3>
        <p className="text-sm text-slate-500">No hay datos de cuadrilla en la sesión. La sesión no incluye nombre ni identificador de cuadrilla.</p>
      </section>
      <section className="space-y-2 border-t border-slate-100 pt-3" aria-labelledby="perfil-disponibilidad">
        <h3 className="text-sm font-semibold" id="perfil-disponibilidad">Disponibilidad</h3>
        <p className="text-xs text-slate-500">Esta opción solo cambia esta pantalla; no se guarda en el servidor.</p>
        <PreferenciaLocal id="cuadrilla-disponibilidad" etiqueta="Disponible para tareas" descripcion="Preferencia local, sin cambios en el servidor." activa={disponible} alCambiar={setDisponible} />
      </section>
    </div>
  );
}

function ContenidoPorRol({ rol, nombreUsuario }: { rol: Rol; nombreUsuario: string }) {
  switch (rol) {
    case "Persona": return <VistaPersona nombreUsuario={nombreUsuario} />;
    case "OperadorCoe": return (<><AccesosRapidos rol="OperadorCoe" /><ContadorVecinos /><PreferenciasCoe /></>);
    case "Administrador": return (<><AccesosRapidos rol="Administrador" /><ContadorVecinos /><PreferenciasAdministrador /></>);
    case "Cuadrilla": return <VistaCuadrilla />;
    default: return null;
  }
}

function Bloque({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`space-y-3 rounded-lg border border-slate-200 bg-white p-4 ${className}`}>{children}</div>;
}

export default function MiPerfil() {
  const { usuario, cerrarSesion } = useAutenticacion();

  if (!usuario) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Mi perfil</h1>
        <Bloque>
          <h2 className="text-sm font-semibold">Sin sesión iniciada</h2>
          <p className="text-sm text-slate-600">No hay datos de perfil disponibles. Iniciá sesión para ver tu perfil.</p>
          <Link href="/login" className="inline-block rounded-md bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800">Ir al inicio de sesión</Link>
        </Bloque>
      </section>
    );
  }

  const inicial = usuario.nombreUsuario.trim().charAt(0).toUpperCase() || "?";

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Mi perfil</h1>
        <p className="text-sm text-slate-600">Datos de tu sesión y accesos según tu rol.</p>
      </header>

      <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <p className="font-medium">Cambios locales</p>
        <p>Los cambios de perfil, contraseña y preferencias de esta pantalla solo quedan mientras la pantalla está abierta. No se guardan en el servidor.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Bloque>
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-200 text-lg font-semibold" aria-hidden="true">{inicial}</div>
            <div>
              <h2 className="font-semibold">{usuario.nombreUsuario}</h2>
              <p className="text-sm text-slate-500">{usuario.detalle}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{ETIQUETAS_ROL[usuario.rol]}</span>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">Sesión activa</span>
          </div>
        </Bloque>

        <Bloque>
          <h2 className="text-sm font-semibold">Datos de la cuenta</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Usuario</dt><dd>{usuario.nombreUsuario}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Rol</dt><dd>{ETIQUETAS_ROL[usuario.rol]}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Identificador (Guid)</dt><dd className="break-all text-right">{usuario.id}</dd></div>
          </dl>
          <button type="button" onClick={cerrarSesion} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">Cerrar sesión</button>
        </Bloque>
      </div>

      <Bloque>
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Sección de {ETIQUETAS_ROL[usuario.rol]}</h2>
        </div>
        <ContenidoPorRol rol={usuario.rol} nombreUsuario={usuario.nombreUsuario} />
      </Bloque>

      <Bloque>
        <PreferenciasNotificaciones />
      </Bloque>
    </section>
  );
}
