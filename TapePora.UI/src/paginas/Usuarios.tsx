import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Pencil, Plus, UserCheck, UserX } from "lucide-react";

import { obtenerUsuarios, type UsuarioLista } from "../api/usuarios";
import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { BannerInfo, EsqueletoPagina } from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";

import "./Usuarios.css";

/** Roles que guarda el servidor; las etiquetas son las que ya usa esta pantalla. */
const ROLES_CONOCIDOS = [
  "Persona",
  "OperadorCoe",
  "Cuadrilla",
  "Administrador",
] as const;

const ETIQUETAS_ROL: Record<string, string> = {
  Persona: "Persona",
  OperadorCoe: "Operador COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administrador",
};

function etiquetaRol(rol: string): string {
  return ETIQUETAS_ROL[rol] ?? rol;
}

/**
 * Vista local: el endpoint solo expone id, nombreUsuario y rol. El nombre
 * mostrado reutiliza nombreUsuario y el estado se asume activo hasta que haya
 * un endpoint que informe la baja.
 */
interface UsuarioLocal {
  id: string;
  nombre: string;
  username: string;
  rol: string;
  activo: boolean;
}

interface FormularioUsuario {
  id: string | null;
  nombre: string;
  username: string;
  password: string;
  rol: string;
}

type Errores = Partial<Record<"nombre" | "username" | "password", string>>;

const formularioVacio: FormularioUsuario = {
  id: null,
  nombre: "",
  username: "",
  password: "",
  rol: "OperadorCoe",
};

function desdeServidor(lista: UsuarioLista[]): UsuarioLocal[] {
  return lista.map(({ id, nombreUsuario, rol }) => ({
    id,
    nombre: nombreUsuario,
    username: nombreUsuario,
    rol,
    activo: true,
  }));
}

function nuevoIdLocal(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}`;
}

export function Usuarios() {
  const { usuario } = useAutenticacion();
  const rolSesion = usuario?.rol ?? null;
  const [usuarios, setUsuarios] = useState<UsuarioLocal[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState("Todos");
  const [formulario, setFormulario] = useState<FormularioUsuario | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [usuarioADesactivar, setUsuarioADesactivar] = useState<UsuarioLocal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (rolSesion && rolSesion !== "Administrador") return;

    let activo = true;
    setCargando(true);

    obtenerUsuarios()
      .then((lista) => {
        if (!activo) return;
        setUsuarios(desdeServidor(Array.isArray(lista) ? lista : []));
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

    return () => {
      activo = false;
    };
  }, [rolSesion]);

  const esEdicion = formulario !== null && formulario.id !== null;

  // El filtro se arma con los roles que devolvió el servidor (y los que surgen
  // de los cambios locales), no con una lista fija de demostración.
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
    setFormulario({ ...formularioVacio });
  };

  const abrirEditar = (usuario: UsuarioLocal) => {
    setErrores({});
    setFormulario({
      id: usuario.id,
      nombre: usuario.nombre,
      username: usuario.username,
      password: "",
      rol: usuario.rol,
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
    if (!f.nombre.trim()) nuevos.nombre = "El nombre es obligatorio";

    if (!f.username.trim()) {
      nuevos.username = "El usuario es obligatorio";
    } else if (/\s/.test(f.username)) {
      nuevos.username = "El usuario no puede tener espacios";
    } else if (usuarios.some((u) => u.username === f.username && u.id !== f.id)) {
      nuevos.username = "Ese usuario ya existe";
    }

    if (f.id === null && f.password.length < 6) {
      nuevos.password = "La contraseña debe tener al menos 6 caracteres";
    }
    return nuevos;
  };

  const guardar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formulario) return;

    const nuevos = validar(formulario);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    if (formulario.id !== null) {
      setUsuarios(
        usuarios.map((u) =>
          u.id === formulario.id
            ? {
                ...u,
                nombre: formulario.nombre,
                username: formulario.username,
                rol: formulario.rol,
              }
            : u,
        ),
      );
    } else {
      setUsuarios([
        ...usuarios,
        {
          id: nuevoIdLocal(),
          nombre: formulario.nombre,
          username: formulario.username,
          rol: formulario.rol,
          activo: true,
        },
      ]);
    }
    cerrarFormulario();
  };

  // ---------- Desactivar / reactivar ----------
  const confirmarDesactivar = () => {
    if (!usuarioADesactivar) return;
    setUsuarios(
      usuarios.map((u) =>
        u.id === usuarioADesactivar.id ? { ...u, activo: false } : u,
      ),
    );
    setUsuarioADesactivar(null);
  };

  const reactivar = (id: string) => {
    setUsuarios(usuarios.map((u) => (u.id === id ? { ...u, activo: true } : u)));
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

      <BannerInfo titulo="Cambios locales">
        La creación, edición y desactivación de usuarios todavía no se guardan
        en el servidor.
      </BannerInfo>

      {/* Buscador, filtro y botón nuevo */}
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

      {/* Tabla */}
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

      {/* Modal crear / editar */}
      {formulario && (
        <div className="usuarios-modal-fondo">
          <form onSubmit={guardar} className="usuarios-modal">
            <h2 className="usuarios-modal__titulo">
              {esEdicion ? "Editar usuario" : "Nuevo usuario"}
            </h2>

            <label className="usuarios-campo">
              <span className="usuarios-campo__etiqueta">Nombre completo</span>
              <input
                name="nombre"
                value={formulario.nombre}
                onChange={cambiarCampo}
                className="usuarios-input"
              />
              {errores.nombre && <span className="usuarios-campo__error">{errores.nombre}</span>}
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

            {!esEdicion && (
              <label className="usuarios-campo">
                <span className="usuarios-campo__etiqueta">Contraseña inicial</span>
                <input
                  type="password"
                  name="password"
                  value={formulario.password}
                  onChange={cambiarCampo}
                  className="usuarios-input"
                />
                {errores.password && (
                  <span className="usuarios-campo__error">{errores.password}</span>
                )}
              </label>
            )}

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

            <div className="usuarios-modal__botones">
              <button
                type="button"
                onClick={cerrarFormulario}
                className="usuarios-boton usuarios-boton--secundario"
              >
                Cancelar
              </button>
              <button type="submit" className="usuarios-boton usuarios-boton--primario">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal confirmar desactivación */}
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
