import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Pencil, Plus, UserCheck, UserX } from "lucide-react";

import { ErrorApi } from "../api/cliente";
import { obtenerCuadrillas, type CuadrillaDto } from "../api/cuadrillas";
import {
  actualizarUsuario,
  crearUsuario,
  desactivarUsuario,
  obtenerUsuarios,
  reactivarUsuario,
  type UsuarioLista,
} from "../api/usuarios";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { EsqueletoPagina } from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";

import "./Usuarios.css";

const ROLES_CONOCIDOS = ["Persona", "OperadorCoe", "Cuadrilla", "Administrador"] as const;

const ETIQUETAS_ROL: Record<string, string> = {
  Persona: "Persona",
  OperadorCoe: "Operador COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administrador",
};

function etiquetaRol(rol: string): string {
  return ETIQUETAS_ROL[rol] ?? rol;
}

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

type Errores = Partial<
  Record<"username" | "password" | "cuadrilla" | "general", string>
>;

const formularioVacio: FormularioUsuario = {
  id: null,
  nombre: "",
  username: "",
  password: "",
  rol: "OperadorCoe",
  cuadrillaId: "",
};

function aLocal(u: UsuarioLista): UsuarioLocal {
  return {
    id: u.id,
    nombre: u.nombreCompleto?.trim() || u.nombreUsuario,
    username: u.nombreUsuario,
    rol: u.rol,
    activo: u.activo ?? true,
    cuadrillaId: u.cuadrillaId ?? null,
  };
}

function mensajeDeError(err: unknown, porDefecto: string): string {
  if (err instanceof ErrorApi) return err.message;
  if (err instanceof Error) {
    if (err.message.includes("409")) return "Ese usuario ya existe.";
    if (err.message.includes("400")) return "Revisá los datos ingresados.";
    if (err.message.includes("403")) return "No tenés permiso para hacer esto.";
  }
  return porDefecto;
}

export function Usuarios() {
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

    obtenerUsuarios()
      .then((lista) => {
        if (!activo) return;
        setUsuarios((Array.isArray(lista) ? lista : []).map(aLocal));
        setError("");
      })
      .catch((fallo: unknown) => {
        if (!activo) return;
        const estado = fallo instanceof Error ? fallo.message : "";
        setError(
          estado.includes("403")
            ? "No tenés permiso para consultar los usuarios del servidor."
            : "No se pudieron cargar los usuarios. Intentá de nuevo.",
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    // Las cuadrillas solo sirven para el selector; si fallan no bloquean la pantalla.
    obtenerCuadrillas()
      .then((lista) => {
        if (activo) setCuadrillas(Array.isArray(lista) ? lista : []);
      })
      .catch(() => {
        if (activo) setCuadrillas([]);
      });

    return () => {
      activo = false;
    };
  }, [rolSesion]);

  const esEdicion = formulario !== null && formulario.id !== null;

  const rolesDisponibles = useMemo(() => {
    const roles = usuarios.map((u) => u.rol);
    if (filtroRol !== "Todos") roles.push(filtroRol);
    return [...new Set(roles)];
  }, [filtroRol, usuarios]);

  const opcionesRol = useMemo(
    () => [...new Set<string>([...ROLES_CONOCIDOS, ...usuarios.map((u) => u.rol)])],
    [usuarios],
  );

  const usuariosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase("es-AR");
    return usuarios.filter(
      (u) =>
        (texto.length === 0 ||
          u.nombre.toLocaleLowerCase("es-AR").includes(texto) ||
          u.username.toLocaleLowerCase("es-AR").includes(texto)) &&
        (filtroRol === "Todos" || u.rol === filtroRol),
    );
  }, [busqueda, filtroRol, usuarios]);

  // ---------- Formulario ----------
  const abrirCrear = () => {
    setErrores({});
    setAvisoAccion("");
    setFormulario({ ...formularioVacio });
  };

  const abrirEditar = (u: UsuarioLocal) => {
    setErrores({});
    setAvisoAccion("");
    setFormulario({
      id: u.id,
      nombre: u.nombre === u.username ? "" : u.nombre,
      username: u.username,
      password: "",
      rol: u.rol,
      cuadrillaId: u.cuadrillaId ?? "",
    });
  };

  const cerrarFormulario = () => {
    setFormulario(null);
    setErrores({});
  };

  const cambiarCampo = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!formulario) return;
    const { name, value } = e.target;
    setFormulario({ ...formulario, [name]: value });
  };

  const validar = (f: FormularioUsuario): Errores => {
    const nuevos: Errores = {};

    if (!f.username.trim()) {
      nuevos.username = "El usuario es obligatorio";
    } else if (/\s/.test(f.username)) {
      nuevos.username = "El usuario no puede tener espacios";
    } else if (
      usuarios.some(
        (u) => u.username.toLowerCase() === f.username.trim().toLowerCase() && u.id !== f.id,
      )
    ) {
      nuevos.username = "Ese usuario ya existe";
    }

    if (f.id === null && f.password.length < 6) {
      nuevos.password = "La contraseña debe tener al menos 6 caracteres";
    }
    if (f.id !== null && f.password && f.password.length < 6) {
      nuevos.password = "La nueva contraseña debe tener al menos 6 caracteres";
    }
    if (f.rol === "Cuadrilla" && !f.cuadrillaId) {
      nuevos.cuadrilla = "Elegí la cuadrilla a la que pertenece";
    }
    return nuevos;
  };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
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
        const actualizado = await actualizarUsuario(formulario.id, {
          nombreUsuario: formulario.username.trim(),
          nombreCompleto,
          rol: formulario.rol,
          cuadrillaId,
          nuevaContrasena: formulario.password || null,
        });
        setUsuarios((previos) =>
          previos.map((u) => (u.id === actualizado.id ? aLocal(actualizado) : u)),
        );
      } else {
        const creado = await crearUsuario({
          nombreUsuario: formulario.username.trim(),
          nombreCompleto,
          contrasena: formulario.password,
          rol: formulario.rol,
          cuadrillaId,
        });
        setUsuarios((previos) => [...previos, aLocal(creado)]);
      }
      cerrarFormulario();
    } catch (err) {
      setErrores({
        general: mensajeDeError(err, "No se pudo guardar el usuario en el servidor."),
      });
    } finally {
      setGuardando(false);
    }
  };

  // ---------- Desactivar / reactivar ----------
  const confirmarDesactivar = async () => {
    if (!usuarioADesactivar) return;
    const objetivo = usuarioADesactivar;
    try {
      await desactivarUsuario(objetivo.id);
      setUsuarios((previos) =>
        previos.map((u) => (u.id === objetivo.id ? { ...u, activo: false } : u)),
      );
      setAvisoAccion("");
    } catch (err) {
      setAvisoAccion(mensajeDeError(err, "No se pudo desactivar el usuario."));
    } finally {
      setUsuarioADesactivar(null);
    }
  };

  const reactivar = async (id: string) => {
    try {
      await reactivarUsuario(id);
      setUsuarios((previos) => previos.map((u) => (u.id === id ? { ...u, activo: true } : u)));
      setAvisoAccion("");
    } catch (err) {
      setAvisoAccion(mensajeDeError(err, "No se pudo reactivar el usuario."));
    }
  };

  const encabezado = <EncabezadoPagina titulo="Gestión de Usuarios" />;

  if (rolSesion && rolSesion !== "Administrador") {
    return (
      <>
        {encabezado}
        <p className="usuarios-vacio" role="alert">
          No tenés permiso para ver esta pantalla.
        </p>
      </>
    );
  }

  if (cargando) {
    return (
      <>
        {encabezado}
        <p className="usuarios-vacio">Cargando usuarios del servidor...</p>
        <EsqueletoPagina variante="tabla" />
      </>
    );
  }

  if (error) {
    return (
      <>
        {encabezado}
        <p className="usuarios-vacio" role="alert">
          {error}
        </p>
      </>
    );
  }

  return (
    <>
      {encabezado}

      {avisoAccion && (
        <p className="usuarios-campo__error" role="alert">
          {avisoAccion}
        </p>
      )}

      <div className="usuarios-barra">
        <input
          type="text"
          placeholder="Buscar por nombre o usuario..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="usuarios-input usuarios-input--buscador"
          aria-label="Buscar usuario"
        />
        <select
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
          className="usuarios-input"
          aria-label="Filtrar por rol"
        >
          <option value="Todos">Todos</option>
          {rolesDisponibles.map((rol) => (
            <option key={rol} value={rol}>
              {etiquetaRol(rol)}
            </option>
          ))}
        </select>
        <div className="usuarios-barra__espacio" />
        <button onClick={abrirCrear} className="usuarios-boton usuarios-boton--primario">
          <Plus size={16} />
          Nuevo usuario
        </button>
      </div>

      <div className="usuarios-tarjeta">
        <table className="usuarios-tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Estado</th>
              <th className="usuarios-tabla__acciones">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuariosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="usuarios-vacio">
                  No se encontraron usuarios.
                </td>
              </tr>
            ) : (
              usuariosFiltrados.map((user) => (
                <tr key={user.id}>
                  <td className="usuarios-tabla__nombre">{user.nombre}</td>
                  <td className="usuarios-tabla__secundario">{user.username}</td>
                  <td>
                    <span className="usuarios-pill usuarios-pill--rol">
                      {etiquetaRol(user.rol)}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`usuarios-pill ${
                        user.activo ? "usuarios-pill--activo" : "usuarios-pill--inactivo"
                      }`}
                    >
                      {user.activo ? "Activo" : "Desactivado"}
                    </span>
                  </td>
                  <td className="usuarios-tabla__acciones">
                    <button
                      onClick={() => abrirEditar(user)}
                      className="usuarios-accion usuarios-accion--editar"
                    >
                      <Pencil size={14} />
                      Editar
                    </button>
                    {user.activo ? (
                      <button
                        onClick={() => setUsuarioADesactivar(user)}
                        className="usuarios-accion usuarios-accion--peligro"
                      >
                        <UserX size={14} />
                        Desactivar
                      </button>
                    ) : (
                      <button
                        onClick={() => reactivar(user.id)}
                        className="usuarios-accion usuarios-accion--editar"
                      >
                        <UserCheck size={14} />
                        Reactivar
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {formulario && (
        <div className="usuarios-modal-fondo">
          <form onSubmit={guardar} className="usuarios-modal">
            <h2 className="usuarios-modal__titulo">
              {esEdicion ? "Editar usuario" : "Nuevo usuario"}
            </h2>

            {errores.general && (
              <p className="usuarios-campo__error" role="alert">
                {errores.general}
              </p>
            )}

            <label className="usuarios-campo">
              <span className="usuarios-campo__etiqueta">Nombre completo</span>
              <input
                name="nombre"
                value={formulario.nombre}
                onChange={cambiarCampo}
                className="usuarios-input"
              />
            </label>

            <label className="usuarios-campo">
              <span className="usuarios-campo__etiqueta">Usuario</span>
              <input
                name="username"
                value={formulario.username}
                onChange={cambiarCampo}
                className="usuarios-input"
              />
              {errores.username && (
                <span className="usuarios-campo__error">{errores.username}</span>
              )}
            </label>

            <label className="usuarios-campo">
              <span className="usuarios-campo__etiqueta">
                {esEdicion ? "Nueva contraseña (opcional)" : "Contraseña inicial"}
              </span>
              <input
                type="password"
                name="password"
                value={formulario.password}
                onChange={cambiarCampo}
                className="usuarios-input"
                autoComplete="new-password"
              />
              {errores.password && (
                <span className="usuarios-campo__error">{errores.password}</span>
              )}
            </label>

            <label className="usuarios-campo">
              <span className="usuarios-campo__etiqueta">Rol</span>
              <select
                name="rol"
                value={formulario.rol}
                onChange={cambiarCampo}
                className="usuarios-input"
              >
                {opcionesRol.map((rol) => (
                  <option key={rol} value={rol}>
                    {etiquetaRol(rol)}
                  </option>
                ))}
              </select>
            </label>

            {formulario.rol === "Cuadrilla" && (
              <label className="usuarios-campo">
                <span className="usuarios-campo__etiqueta">Cuadrilla</span>
                <select
                  name="cuadrillaId"
                  value={formulario.cuadrillaId}
                  onChange={cambiarCampo}
                  className="usuarios-input"
                >
                  <option value="">Elegí una cuadrilla...</option>
                  {cuadrillas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                {errores.cuadrilla && (
                  <span className="usuarios-campo__error">{errores.cuadrilla}</span>
                )}
              </label>
            )}

            <div className="usuarios-modal__botones">
              <button
                type="button"
                onClick={cerrarFormulario}
                className="usuarios-boton usuarios-boton--secundario"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="usuarios-boton usuarios-boton--primario"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {usuarioADesactivar && (
        <div className="usuarios-modal-fondo">
          <div className="usuarios-modal usuarios-modal--chico">
            <h2 className="usuarios-modal__titulo">Desactivar usuario</h2>
            <p className="usuarios-modal__texto">
              ¿Seguro que querés desactivar a <strong>{usuarioADesactivar.nombre}</strong>? No va a
              poder ingresar, pero sus tareas y reportes se conservan.
            </p>
            <div className="usuarios-modal__botones" style={{ marginTop: 0 }}>
              <button
                onClick={() => setUsuarioADesactivar(null)}
                className="usuarios-boton usuarios-boton--secundario"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarDesactivar}
                className="usuarios-boton usuarios-boton--peligro"
              >
                Desactivar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}