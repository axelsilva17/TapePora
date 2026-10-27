import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Pencil, Plus, UserCheck, UserX } from "lucide-react";

import { EncabezadoPagina } from "../componentes/layout/EncabezadoPagina";
import { EsqueletoPagina } from "../componentes/ui";
import { useCargaSimulada } from "../hooks/useCargaSimulada";

import "./Usuarios.css";

type Rol = "Operador COE" | "Cuadrilla";

interface Usuario {
  id: number;
  nombre: string;
  username: string;
  rol: Rol;
  activo: boolean;
}

interface FormularioUsuario {
  id: number | null;
  nombre: string;
  username: string;
  password: string;
  rol: Rol;
}

type Errores = Partial<Record<"nombre" | "username" | "password", string>>;

// Cuando llegue el login, esto vendrá del usuario autenticado.
// Solo "administrador" debería poder ver esta pantalla.
const rolActual: string = "administrador";

const ROLES: Rol[] = ["Operador COE", "Cuadrilla"];

const formularioVacio: FormularioUsuario = {
  id: null,
  nombre: "",
  username: "",
  password: "",
  rol: ROLES[0],
};

const usuariosMock: Usuario[] = [
  { id: 1, nombre: "Carlos Gomez", username: "cgomez", rol: "Operador COE", activo: true },
  { id: 2, nombre: "Ana Perez", username: "aperez", rol: "Cuadrilla", activo: true },
  { id: 3, nombre: "Luis Ramirez", username: "lramirez", rol: "Cuadrilla", activo: false },
  { id: 4, nombre: "María Benítez", username: "mbenitez", rol: "Operador COE", activo: true },
];

export function Usuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>(usuariosMock);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState<"Todos" | Rol>("Todos");
  const [formulario, setFormulario] = useState<FormularioUsuario | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [usuarioADesactivar, setUsuarioADesactivar] = useState<Usuario | null>(null);
  const cargando = useCargaSimulada();

  const esEdicion = formulario !== null && formulario.id !== null;

  // ---------- Filtrado ----------
  const usuariosFiltrados = usuarios.filter((u) => {
    const texto = busqueda.toLowerCase();
    const coincideTexto =
      u.nombre.toLowerCase().includes(texto) || u.username.toLowerCase().includes(texto);
    const coincideRol = filtroRol === "Todos" || u.rol === filtroRol;
    return coincideTexto && coincideRol;
  });

  // ---------- Formulario ----------
  const abrirCrear = () => {
    setErrores({});
    setFormulario({ ...formularioVacio });
  };

  const abrirEditar = (usuario: Usuario) => {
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
            ? { ...u, nombre: formulario.nombre, username: formulario.username, rol: formulario.rol }
            : u
        )
      );
    } else {
      const nuevoId = usuarios.length ? Math.max(...usuarios.map((u) => u.id)) + 1 : 1;
      setUsuarios([
        ...usuarios,
        {
          id: nuevoId,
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
      usuarios.map((u) => (u.id === usuarioADesactivar.id ? { ...u, activo: false } : u))
    );
    setUsuarioADesactivar(null);
  };

  const reactivar = (id: number) => {
    setUsuarios(usuarios.map((u) => (u.id === id ? { ...u, activo: true } : u)));
  };

  // ---------- Pantalla ----------
  if (rolActual !== "administrador") {
    return <p>No tenés permiso para ver esta pantalla.</p>;
  }

  if (cargando) return <EsqueletoPagina variante="tabla" />;

  return (
    <>
      <EncabezadoPagina titulo="Gestión de Usuarios" />

      {/* Buscador, filtro y botón nuevo */}
      <div className="usuarios-barra">
        <input
          type="text"
          placeholder="Buscar por nombre o usuario..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="usuarios-input usuarios-input--buscador"
        />
        <select
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value as "Todos" | Rol)}
          className="usuarios-input"
        >
          <option>Todos</option>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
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
            {usuariosFiltrados.length === 0 && (
              <tr>
                <td colSpan={5} className="usuarios-vacio">
                  No se encontraron usuarios.
                </td>
              </tr>
            )}
            {usuariosFiltrados.map((user) => (
              <tr key={user.id}>
                <td className="usuarios-tabla__nombre">{user.nombre}</td>
                <td className="usuarios-tabla__secundario">{user.username}</td>
                <td>
                  <span className="usuarios-pill usuarios-pill--rol">{user.rol}</span>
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
            ))}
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
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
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