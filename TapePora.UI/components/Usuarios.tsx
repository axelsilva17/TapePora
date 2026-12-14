"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";

import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { mostrarAviso } from "@/lib/avisoFlotante";
import { EsqueletoLista } from "@/components/Esqueleto";

const ROLES_CONOCIDOS = ["Persona", "OperadorCoe", "Cuadrilla", "Administrador"] as const;

const ETIQUETAS_ROL: Record<string, string> = {
  Persona: "Persona",
  OperadorCoe: "Operador COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administrador",
};

function etiquetaRol(rol: string): string { return ETIQUETAS_ROL[rol] ?? rol; }

interface UsuarioLista {
  id: string;
  nombreUsuario: string;
  nombreCompleto?: string | null;
  rol: string;
  activo?: boolean;
  cuadrillaId?: string | null;
}

interface CuadrillaDto { id: string; nombre: string; activa: boolean }

interface UsuarioLocal {
  id: string;
  nombre: string;
  username: string;
  rol: string;
  activo: boolean;
  cuadrillaId: string | null;
}

interface FormularioUsuario {
  id: string | null;
  nombre: string;
  username: string;
  password: string;
  rol: string;
  cuadrillaId: string;
}

type Errores = Partial<Record<"username" | "password" | "cuadrilla" | "general", string>>;

const formularioVacio: FormularioUsuario = { id: null, nombre: "", username: "", password: "", rol: "OperadorCoe", cuadrillaId: "" };

function aLocal(u: UsuarioLista): UsuarioLocal {
  return { id: u.id, nombre: u.nombreCompleto?.trim() || u.nombreUsuario, username: u.nombreUsuario, rol: u.rol, activo: u.activo ?? true, cuadrillaId: u.cuadrillaId ?? null };
}

function mensajeDeError(err: unknown, porDefecto: string): string {
  if (err instanceof Error) {
    if (err.message.includes("409")) return "Ese usuario ya existe.";
    if (err.message.includes("400")) return "Revisá los datos ingresados.";
    if (err.message.includes("403")) return "No tenés permiso para hacer esto.";
    if (err.message) return err.message === porDefecto ? err.message : porDefecto;
  }
  return porDefecto;
}

export default function Usuarios() {
  const { usuario } = useAutenticacion();
  const rolSesion = usuario?.rol ?? null;
  const [usuarios, setUsuarios] = useState<UsuarioLocal[]>([]);
  const [cuadrillas, setCuadrillas] = useState<CuadrillaDto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("Todos");
  const [formulario, setFormulario] = useState<FormularioUsuario | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [usuarioADesactivar, setUsuarioADesactivar] = useState<UsuarioLocal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [avisoAccion, setAvisoAccion] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (rolSesion && rolSesion !== "Administrador") return;
    let activo = true;
    setCargando(true);

    fetch("/api/usuarios", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<UsuarioLista[]>) : Promise.reject(new Error(String(r.status)))))
      .then((lista) => { if (activo) { setUsuarios((Array.isArray(lista) ? lista : []).map(aLocal)); setError(""); } })
      .catch((fallo: unknown) => {
        if (!activo) return;
        const mensaje = fallo instanceof Error ? fallo.message : "";
        setError(mensaje.includes("403") ? "No tenés permiso para consultar los usuarios del servidor." : "No se pudieron cargar los usuarios. Intentá de nuevo.");
      })
      .finally(() => { if (activo) setCargando(false); });

    fetch("/api/cuadrillas", { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<CuadrillaDto[]>) : Promise.reject(new Error())))
      .then((lista) => { if (activo) setCuadrillas(Array.isArray(lista) ? lista : []); })
      .catch(() => { if (activo) setCuadrillas([]); });

    return () => { activo = false; };
  }, [rolSesion]);

  const esEdicion = formulario !== null && formulario.id !== null;

  const rolesDisponibles = useMemo(() => {
    const roles = usuarios.map((u) => u.rol);
    if (filtroRol !== "Todos") roles.push(filtroRol);
    return [...new Set(roles)];
  }, [filtroRol, usuarios]);

  const opcionesRol = useMemo(() => [...new Set<string>([...ROLES_CONOCIDOS, ...usuarios.map((u) => u.rol)])], [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase("es-AR");
    return usuarios.filter(
      (u) => (texto.length === 0 || u.nombre.toLocaleLowerCase("es-AR").includes(texto) || u.username.toLocaleLowerCase("es-AR").includes(texto)) &&
        (filtroRol === "Todos" || u.rol === filtroRol),
    );
  }, [busqueda, filtroRol, usuarios]);

  function abrirCrear() { setErrores({}); setAvisoAccion(""); setFormulario({ ...formularioVacio }); }
  function abrirEditar(u: UsuarioLocal) {
    setErrores({}); setAvisoAccion("");
    setFormulario({ id: u.id, nombre: u.nombre === u.username ? "" : u.nombre, username: u.username, password: "", rol: u.rol, cuadrillaId: u.cuadrillaId ?? "" });
  }
  function cerrarFormulario() { setFormulario(null); setErrores({}); }

  function cambiarCampo(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    if (!formulario) return;
    const { name, value } = e.target;
    setFormulario({ ...formulario, [name]: value });
  }

  function validar(f: FormularioUsuario): Errores {
    const nuevos: Errores = {};
    if (!f.username.trim()) nuevos.username = "El usuario es obligatorio";
    else if (/\s/.test(f.username)) nuevos.username = "El usuario no puede tener espacios";
    else if (usuarios.some((u) => u.username.toLowerCase() === f.username.trim().toLowerCase() && u.id !== f.id)) nuevos.username = "Ese usuario ya existe";

    if (f.id === null && f.password.length < 6) nuevos.password = "La contraseña debe tener al menos 6 caracteres";
    if (f.id !== null && f.password && f.password.length < 6) nuevos.password = "La nueva contraseña debe tener al menos 6 caracteres";
    if (f.rol === "Cuadrilla" && !f.cuadrillaId) nuevos.cuadrilla = "Elegí la cuadrilla a la que pertenece";
    return nuevos;
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formulario || guardando) return;
    const nuevos = validar(formulario);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    const cuadrillaId = formulario.rol === "Cuadrilla" ? formulario.cuadrillaId : null;
    const nombreCompleto = formulario.nombre.trim() || null;
    setGuardando(true);
    try {
      if (formulario.id !== null) {
        const r = await fetch(`/api/usuarios/${formulario.id}`, {
          method: "PUT", headers: { "content-type": "application/json" }, credentials: "include",
          body: JSON.stringify({ nombreUsuario: formulario.username.trim(), nombreCompleto, rol: formulario.rol, cuadrillaId, nuevaContrasena: formulario.password || null }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const actualizado = (await r.json()) as UsuarioLista;
        setUsuarios((previos) => previos.map((u) => (u.id === actualizado.id ? aLocal(actualizado) : u)));
      } else {
        const r = await fetch("/api/usuarios", {
          method: "POST", headers: { "content-type": "application/json" }, credentials: "include",
          body: JSON.stringify({ nombreUsuario: formulario.username.trim(), nombreCompleto, contrasena: formulario.password, rol: formulario.rol, cuadrillaId }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const creado = (await r.json()) as UsuarioLista;
        setUsuarios((previos) => [...previos, aLocal(creado)]);
      }
      mostrarAviso(formulario.id !== null ? "Usuario actualizado" : "Usuario creado");
      cerrarFormulario();
    } catch (err) {
      setErrores({ general: mensajeDeError(err, "No se pudo guardar el usuario en el servidor.") });
    } finally { setGuardando(false); }
  }

  async function confirmarDesactivar() {
    if (!usuarioADesactivar) return;
    const objetivo = usuarioADesactivar;
    try {
      const r = await fetch(`/api/usuarios/${objetivo.id}/desactivar`, { method: "PATCH", credentials: "include" });
      if (!r.ok) throw new Error(String(r.status));
      setUsuarios((previos) => previos.map((u) => (u.id === objetivo.id ? { ...u, activo: false } : u)));
      setAvisoAccion("");
      mostrarAviso(`Desactivaste a ${objetivo.username}`, "info");
    } catch (err) { setAvisoAccion(mensajeDeError(err, "No se pudo desactivar el usuario.")); }
    finally { setUsuarioADesactivar(null); }
  }

  async function reactivar(id: string) {
    try {
      const r = await fetch(`/api/usuarios/${id}/reactivar`, { method: "PATCH", credentials: "include" });
      if (!r.ok) throw new Error(String(r.status));
      setUsuarios((previos) => previos.map((u) => (u.id === id ? { ...u, activo: true } : u)));
      setAvisoAccion("");
      mostrarAviso("Usuario reactivado");
    } catch (err) { setAvisoAccion(mensajeDeError(err, "No se pudo reactivar el usuario.")); }
  }

  if (rolSesion && rolSesion !== "Administrador") {
    return <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">No tenés permiso para ver esta pantalla.</p>;
  }

  if (cargando) return <EsqueletoLista filas={5} etiqueta="Cargando usuarios" />;

  if (error) return <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>;

  return (
    <div className="space-y-4">
      {avisoAccion && <p className="text-sm text-red-700" role="alert">{avisoAccion}</p>}

      <div className="tp-usuarios-toolbar flex flex-wrap items-center gap-3">
        <input type="text" placeholder="Buscar por nombre o usuario..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm sm:w-64" aria-label="Buscar usuario" />
        <select value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)} className="w-full rounded-md border border-[var(--color-menta)] px-3 py-2 text-sm sm:w-auto" aria-label="Filtrar por rol">
          <option value="Todos">Todos</option>
          {rolesDisponibles.map((rol) => (<option key={rol} value={rol}>{etiquetaRol(rol)}</option>))}
        </select>
        <div className="hidden flex-1 sm:block" />
        <button type="button" onClick={abrirCrear} className="tp-boton tp-boton-primario w-full sm:w-auto">+ Nuevo usuario</button>
      </div>

      <div className="tp-tabla-usuarios-contenedor overflow-x-auto rounded-lg border border-[var(--color-menta)] bg-white">
        <table className="tp-tabla-usuarios w-full text-left text-sm">
          <thead className="border-b border-[var(--color-menta)] bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Usuario</th><th className="px-4 py-3">Rol</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Acciones</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuariosFiltrados.length === 0 ? (
              <tr className="tp-tabla-usuarios-vacia"><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No se encontraron usuarios.</td></tr>
            ) : usuariosFiltrados.map((user) => (
              <tr key={user.id} className="tp-tabla-usuarios-fila">
                <td data-label="Nombre" className="px-4 py-3 font-medium">{user.nombre}</td>
                <td data-label="Usuario" className="px-4 py-3 text-slate-500">{user.username}</td>
                <td data-label="Rol" className="px-4 py-3"><span className="pildora">{etiquetaRol(user.rol)}</span></td>
                <td data-label="Estado" className="px-4 py-3">
                  <span className={`pildora ${user.activo ? "exito" : ""}`}>{user.activo ? "Activo" : "Desactivado"}</span>
                </td>
                <td data-label="Acciones" className="px-4 py-3 text-right">
                  <div className="tp-tabla-usuarios-acciones flex justify-end gap-2">
                    <button type="button" onClick={() => abrirEditar(user)} className="tp-boton tp-boton-secundario">Editar</button>
                    {user.activo ? (
                      <button type="button" onClick={() => setUsuarioADesactivar(user)} className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50">Desactivar</button>
                    ) : (
                      <button type="button" onClick={() => reactivar(user.id)} className="tp-boton tp-boton-secundario">Reactivar</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formulario && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="flex min-h-full items-start justify-center sm:items-center">
            <form onSubmit={guardar} className="my-4 w-full max-w-md max-h-[90vh] space-y-3 overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
              <h2 className="text-lg font-semibold">{esEdicion ? "Editar usuario" : "Nuevo usuario"}</h2>
              {errores.general && <p className="text-sm text-red-700" role="alert">{errores.general}</p>}

              <div>
                <label htmlFor="nombre" className="block text-sm font-medium">Nombre completo</label>
                <input id="nombre" name="nombre" value={formulario.nombre} onChange={cambiarCampo} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
              </div>
              <div>
                <label htmlFor="username" className="block text-sm font-medium">Usuario</label>
                <input id="username" name="username" value={formulario.username} onChange={cambiarCampo} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
                {errores.username && <span className="text-xs text-red-700">{errores.username}</span>}
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium">{esEdicion ? "Nueva contraseña (opcional)" : "Contraseña inicial"}</label>
                <input id="password" type="password" name="password" value={formulario.password} onChange={cambiarCampo} autoComplete="new-password" className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2" />
                {errores.password && <span className="text-xs text-red-700">{errores.password}</span>}
              </div>
              <div>
                <label htmlFor="rol" className="block text-sm font-medium">Rol</label>
                <select id="rol" name="rol" value={formulario.rol} onChange={cambiarCampo} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2">
                  {opcionesRol.map((rol) => (<option key={rol} value={rol}>{etiquetaRol(rol)}</option>))}
                </select>
              </div>
              {formulario.rol === "Cuadrilla" && (
                <div>
                  <label htmlFor="cuadrillaId" className="block text-sm font-medium">Cuadrilla</label>
                  <select id="cuadrillaId" name="cuadrillaId" value={formulario.cuadrillaId} onChange={cambiarCampo} className="mt-1 w-full rounded-md border border-[var(--color-menta)] px-3 py-2">
                    <option value="">Elegí una cuadrilla...</option>
                    {cuadrillas.map((c) => (<option key={c.id} value={c.id}>{c.nombre}</option>))}
                  </select>
                  {errores.cuadrilla && <span className="text-xs text-red-700">{errores.cuadrilla}</span>}
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={cerrarFormulario} className="tp-boton tp-boton-secundario">Cancelar</button>
                <button type="submit" disabled={guardando} className="tp-boton tp-boton-primario">{guardando ? "Guardando..." : "Guardar"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {usuarioADesactivar && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="flex min-h-full items-start justify-center sm:items-center">
            <div className="my-4 w-full max-w-sm max-h-[90vh] space-y-3 overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
              <h2 className="text-lg font-semibold">Desactivar usuario</h2>
              <p className="text-sm">¿Seguro que querés desactivar a <strong>{usuarioADesactivar.nombre}</strong>? No va a poder ingresar, pero sus tareas y reportes se conservan.</p>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setUsuarioADesactivar(null)} className="tp-boton tp-boton-secundario">Cancelar</button>
                <button type="button" onClick={confirmarDesactivar} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Desactivar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
