import { ArrowLeft, LogIn, MapPin, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import {
  aUsuarioPublico,
  iniciarSesionApi,
  registrarVecinoApi,
} from "../api/autenticacion";
import { PaginaSimple } from "../componentes/layout/PaginaSimple";
import {
  Boton,
  Campo,
  Entrada,
  OpcionRadio,
  Tarjeta,
} from "../componentes/ui";
import { useAutenticacion } from "../contexto/ContextoAutenticacion";
import { rutaInicioPorRol } from "../navegacion/rutas";
import type {
  CampoRegistro,
  DatosRegistroVecino,
  ErroresRegistro,
} from "../tipos/cuentas";
import type { Rol } from "../tipos/usuario";
import estilos from "./Login.module.css";

type ModoVecino = "ingresar" | "registrar";

interface ErroresAcceso {
  nombreUsuario?: string;
  contrasena?: string;
  general?: string;
}

const REGISTRO_INICIAL: DatosRegistroVecino = {
  nombre: "",
  apellido: "",
  nombreUsuario: "",
  contrasena: "",
  confirmarContrasena: "",
};

/** Textos de apoyo por rol; son etiquetas de la interfaz, no cuentas ni datos guardados. */
const descripcionPorRol: Record<Rol, string> = {
  Persona: "Vecino: avisa cómo está su calle y consulta el estado de las calles.",
  OperadorCoe: "Operadora del COE: ve todo en un mapa y decide qué hacer.",
  Cuadrilla: "Responsable de cuadrilla: ve su tarea y marca el avance.",
  Administrador: "Administrador: gestiona usuarios y supervisa el sistema.",
};

function MensajeError({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;

  return (
    <span id={id} className={estilos.error} role="alert">
      {mensaje}
    </span>
  );
}

export function Login() {
  const { usuario, iniciarSesion } = useAutenticacion();
  const navegar = useNavigate();

  const [administradorVisible, setAdministradorVisible] = useState(false);
  const clicsTitulo = useRef<number[]>([]);
  const temporizadorClics = useRef<number | undefined>(undefined);

  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);
  const [rolElegido, setRolElegido] = useState<Rol | null>(null);
  const [modoVecino, setModoVecino] = useState<ModoVecino>("ingresar");

  const [nombreUsuario, setNombreUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [erroresAcceso, setErroresAcceso] = useState<ErroresAcceso>({});

  const [registro, setRegistro] = useState<DatosRegistroVecino>(REGISTRO_INICIAL);
  const [erroresRegistro, setErroresRegistro] = useState<ErroresRegistro>({});
  const [errorRegistroGeneral, setErrorRegistroGeneral] = useState("");

  useEffect(() => () => window.clearTimeout(temporizadorClics.current), []);

  const opcionesRol: { rol: Rol; nombre: string }[] = [
    { rol: "OperadorCoe", nombre: "COE" },
    { rol: "Cuadrilla", nombre: "Cuadrilla" },
    { rol: "Persona", nombre: "Vecino" },
    ...(administradorVisible
      ? [{ rol: "Administrador" as Rol, nombre: "Administrador" }]
      : []),
  ];

  if (usuario) {
    return <Navigate to={rutaInicioPorRol[usuario.rol]} replace />;
  }

  function registrarClicTitulo() {
    window.clearTimeout(temporizadorClics.current);

    const ahora = Date.now();
    const recientes = clicsTitulo.current.filter(
      (momento) => ahora - momento <= 3000,
    );
    recientes.push(ahora);

    if (recientes.length >= 5 && !administradorVisible) {
      setAdministradorVisible(true);
      clicsTitulo.current = [];
      return;
    }

    clicsTitulo.current = recientes;
    temporizadorClics.current = window.setTimeout(() => {
      clicsTitulo.current = [];
    }, 3000);
  }

  function confirmarRol() {
    if (!rolSeleccionado) return;
    setRolElegido(rolSeleccionado);
  }

  function volverAElegirRol() {
    setRolElegido(null);
    setRolSeleccionado(null);
    setModoVecino("ingresar");
    setNombreUsuario("");
    setContrasena("");
    setErroresAcceso({});
    setRegistro(REGISTRO_INICIAL);
    setErroresRegistro({});
    setErrorRegistroGeneral("");
  }

  function actualizarAcceso(campo: "nombreUsuario" | "contrasena", valor: string) {
    if (campo === "nombreUsuario") {
      setNombreUsuario(valor);
    } else {
      setContrasena(valor);
    }

    setErroresAcceso((previos) => ({
      ...previos,
      [campo]: undefined,
      general: undefined,
    }));
  }

  function actualizarRegistro(campo: CampoRegistro, valor: string) {
    setRegistro((previo) => ({ ...previo, [campo]: valor }));
    setErroresRegistro((previos) => ({ ...previos, [campo]: undefined }));
  }

  async function ingresar() {
    if (!rolElegido) return;

    const errores: ErroresAcceso = {};

    if (!nombreUsuario.trim()) {
      errores.nombreUsuario = "Ingresá tu nombre de usuario.";
    }

    if (!contrasena) {
      errores.contrasena = "Ingresá tu contraseña.";
    }

    if (Object.keys(errores).length > 0) {
      setErroresAcceso(errores);
      return;
    }

    setErroresAcceso({});

    try {
      const respuesta = await iniciarSesionApi(
        nombreUsuario.trim(),
        contrasena,
        rolElegido,
      );
      const usuarioSesion = aUsuarioPublico(respuesta);
      iniciarSesion(usuarioSesion);
      navegar(rutaInicioPorRol[usuarioSesion.rol]);
    } catch {
      setErroresAcceso({ general: "Usuario o contraseña incorrectos." });
    }
  }

  async function crearCuenta() {
    const nombre = registro.nombre.trim();
    const apellido = registro.apellido.trim();
    const nombreUsuarioNuevo = registro.nombreUsuario.trim();
    const errores: ErroresRegistro = {};

    if (!nombre) errores.nombre = "Ingresá tu nombre.";
    if (!apellido) errores.apellido = "Ingresá tu apellido.";

    if (!nombreUsuarioNuevo) {
      errores.nombreUsuario = "Ingresá un nombre de usuario.";
    } else if (nombreUsuarioNuevo.length < 3) {
      errores.nombreUsuario = "El nombre de usuario debe tener al menos 3 caracteres.";
    }

    if (!registro.contrasena) {
      errores.contrasena = "Ingresá una contraseña.";
    } else if (registro.contrasena.length < 6) {
      errores.contrasena = "La contraseña debe tener al menos 6 caracteres.";
    }

    if (!registro.confirmarContrasena) {
      errores.confirmarContrasena = "Repetí la contraseña.";
    } else if (
      registro.contrasena &&
      registro.confirmarContrasena !== registro.contrasena
    ) {
      errores.confirmarContrasena = "Las contraseñas no coinciden.";
    }

    if (Object.keys(errores).length > 0) {
      setErroresRegistro(errores);
      return;
    }

    setErroresRegistro({});
    setErrorRegistroGeneral("");

    try {
      const respuesta = await registrarVecinoApi({
        nombre,
        apellido,
        nombreUsuario: nombreUsuarioNuevo,
        clave: registro.contrasena,
      });
      const usuarioSesion = aUsuarioPublico(respuesta);
      iniciarSesion(usuarioSesion);
      navegar(rutaInicioPorRol[usuarioSesion.rol]);
    } catch (error) {
      setErrorRegistroGeneral(
        error instanceof Error && error.message.includes("409")
          ? "Ese nombre de usuario ya está en uso."
          : "No se pudo crear la cuenta. Intente de nuevo.",
      );
    }
  }

  if (!rolElegido) {
    return (
      <PaginaSimple className={estilos.columna}>
        <Tarjeta className={estilos.tarjeta}>
          <div className={estilos.encabezado}>
            <h1 className={estilos.titulo}>
              <button
                type="button"
                className={estilos.tituloBoton}
                onClick={registrarClicTitulo}
              >
                Entrar a TapePorãApp
              </button>
            </h1>
            <p className={estilos.bajada}>
              Elegí tu rol para ingresar. Solo los vecinos pueden crear una
              cuenta nueva.
            </p>
          </div>

          <fieldset className={estilos.grupoRadios}>
            <legend className={estilos.legenda}>Rol</legend>
            {opcionesRol.map((opcion) => (
              <OpcionRadio
                key={opcion.rol}
                nombre="rol"
                valor={opcion.rol}
                titulo={opcion.nombre}
                descripcion={descripcionPorRol[opcion.rol]}
                seleccionado={rolSeleccionado === opcion.rol}
                onCambio={() => setRolSeleccionado(opcion.rol)}
              />
            ))}
          </fieldset>

          <div className={estilos.acciones}>
            <Boton
              anchoCompleto
              onClick={confirmarRol}
              disabled={!rolSeleccionado}
            >
              Continuar
            </Boton>
            <Boton
              variante="secundario"
              anchoCompleto
              onClick={() => navegar("/mapa")}
              icono={<MapPin size={14} />}
            >
              Ver mapa como invitado
            </Boton>
          </div>
        </Tarjeta>
      </PaginaSimple>
    );
  }

  const nombreRol =
    opcionesRol.find((opcion) => opcion.rol === rolElegido)?.nombre ?? "";
  const esVecino = rolElegido === "Persona";
  const registrando = esVecino && modoVecino === "registrar";

  const tituloAcceso = registrando
    ? "Crear cuenta de vecino"
    : esVecino
      ? "Acceso de vecino"
      : `Acceso ${nombreRol}`;

  const bajadaAcceso = registrando
    ? "Solo los vecinos pueden registrarse. La cuenta se crea en el servidor."
    : esVecino
      ? "Ingresá con tu cuenta para informar el estado de las calles."
      : `Ingresá con tu cuenta de ${nombreRol}.`;

  return (
    <PaginaSimple className={estilos.columna}>
      <Tarjeta className={estilos.tarjeta}>
        <div className={estilos.encabezado}>
          <h1 className={estilos.titulo}>{tituloAcceso}</h1>
          <p className={estilos.bajada}>{bajadaAcceso}</p>
        </div>

        {esVecino ? (
          <div className={estilos.pestanas}>
            <Boton
              className={estilos.pestana}
              variante={modoVecino === "ingresar" ? "primario" : "secundario"}
              onClick={() => {
                setModoVecino("ingresar");
                setErroresRegistro({});
              }}
            >
              Iniciar sesión
            </Boton>
            <Boton
              className={estilos.pestana}
              variante={modoVecino === "registrar" ? "primario" : "secundario"}
              onClick={() => {
                setModoVecino("registrar");
                setErroresAcceso({});
              }}
              icono={<UserPlus size={14} />}
            >
              Crear cuenta
            </Boton>
          </div>
        ) : null}

        {registrando ? (
          <>
            {errorRegistroGeneral ? (
              <p className={estilos.errorGeneral} role="alert">
                {errorRegistroGeneral}
              </p>
            ) : null}

            <div className={estilos.campos}>
              <Campo etiqueta="Nombre" htmlFor="registro-nombre">
                <Entrada
                  id="registro-nombre"
                  value={registro.nombre}
                  onChange={(evento) =>
                    actualizarRegistro("nombre", evento.target.value)
                  }
                  autoComplete="given-name"
                  className={
                    erroresRegistro.nombre ? estilos.controlError : undefined
                  }
                  aria-invalid={Boolean(erroresRegistro.nombre)}
                  aria-describedby={
                    erroresRegistro.nombre ? "error-registro-nombre" : undefined
                  }
                />
                <MensajeError
                  id="error-registro-nombre"
                  mensaje={erroresRegistro.nombre}
                />
              </Campo>

              <Campo etiqueta="Apellido" htmlFor="registro-apellido">
                <Entrada
                  id="registro-apellido"
                  value={registro.apellido}
                  onChange={(evento) =>
                    actualizarRegistro("apellido", evento.target.value)
                  }
                  autoComplete="family-name"
                  className={
                    erroresRegistro.apellido ? estilos.controlError : undefined
                  }
                  aria-invalid={Boolean(erroresRegistro.apellido)}
                  aria-describedby={
                    erroresRegistro.apellido
                      ? "error-registro-apellido"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-registro-apellido"
                  mensaje={erroresRegistro.apellido}
                />
              </Campo>

              <Campo etiqueta="Nombre de usuario" htmlFor="registro-usuario">
                <Entrada
                  id="registro-usuario"
                  value={registro.nombreUsuario}
                  onChange={(evento) =>
                    actualizarRegistro("nombreUsuario", evento.target.value)
                  }
                  autoComplete="username"
                  className={
                    erroresRegistro.nombreUsuario
                      ? estilos.controlError
                      : undefined
                  }
                  aria-invalid={Boolean(erroresRegistro.nombreUsuario)}
                  aria-describedby={
                    erroresRegistro.nombreUsuario
                      ? "error-registro-usuario"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-registro-usuario"
                  mensaje={erroresRegistro.nombreUsuario}
                />
              </Campo>

              <Campo etiqueta="Contraseña" htmlFor="registro-contrasena">
                <Entrada
                  id="registro-contrasena"
                  type="password"
                  value={registro.contrasena}
                  onChange={(evento) =>
                    actualizarRegistro("contrasena", evento.target.value)
                  }
                  autoComplete="new-password"
                  className={
                    erroresRegistro.contrasena ? estilos.controlError : undefined
                  }
                  aria-invalid={Boolean(erroresRegistro.contrasena)}
                  aria-describedby={
                    erroresRegistro.contrasena
                      ? "error-registro-contrasena"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-registro-contrasena"
                  mensaje={erroresRegistro.contrasena}
                />
              </Campo>

              <Campo
                etiqueta="Confirmar contraseña"
                htmlFor="registro-confirmar"
              >
                <Entrada
                  id="registro-confirmar"
                  type="password"
                  value={registro.confirmarContrasena}
                  onChange={(evento) =>
                    actualizarRegistro(
                      "confirmarContrasena",
                      evento.target.value,
                    )
                  }
                  autoComplete="new-password"
                  className={
                    erroresRegistro.confirmarContrasena
                      ? estilos.controlError
                      : undefined
                  }
                  aria-invalid={Boolean(erroresRegistro.confirmarContrasena)}
                  aria-describedby={
                    erroresRegistro.confirmarContrasena
                      ? "error-registro-confirmar"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-registro-confirmar"
                  mensaje={erroresRegistro.confirmarContrasena}
                />
              </Campo>
            </div>

            <div className={estilos.acciones}>
              <Boton
                anchoCompleto
                onClick={crearCuenta}
                icono={<UserPlus size={14} />}
              >
                Crear cuenta
              </Boton>
            </div>
          </>
        ) : (
          <>
            {erroresAcceso.general ? (
              <p className={estilos.errorGeneral} role="alert">
                {erroresAcceso.general}
              </p>
            ) : null}

            <div className={estilos.campos}>
              <Campo etiqueta="Nombre de usuario" htmlFor="acceso-usuario">
                <Entrada
                  id="acceso-usuario"
                  value={nombreUsuario}
                  onChange={(evento) =>
                    actualizarAcceso("nombreUsuario", evento.target.value)
                  }
                  onKeyDown={(evento) => {
                    if (evento.key === "Enter") {
                      evento.preventDefault();
                      void ingresar();
                    }
                  }}
                  autoComplete="username"
                  className={
                    erroresAcceso.nombreUsuario ? estilos.controlError : undefined
                  }
                  aria-invalid={Boolean(erroresAcceso.nombreUsuario)}
                  aria-describedby={
                    erroresAcceso.nombreUsuario
                      ? "error-acceso-usuario"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-acceso-usuario"
                  mensaje={erroresAcceso.nombreUsuario}
                />
              </Campo>

              <Campo etiqueta="Contraseña" htmlFor="acceso-contrasena">
                <Entrada
                  id="acceso-contrasena"
                  type="password"
                  value={contrasena}
                  onChange={(evento) =>
                    actualizarAcceso("contrasena", evento.target.value)
                  }
                  onKeyDown={(evento) => {
                    if (evento.key === "Enter") {
                      evento.preventDefault();
                      void ingresar();
                    }
                  }}
                  autoComplete="current-password"
                  className={
                    erroresAcceso.contrasena ? estilos.controlError : undefined
                  }
                  aria-invalid={Boolean(erroresAcceso.contrasena)}
                  aria-describedby={
                    erroresAcceso.contrasena
                      ? "error-acceso-contrasena"
                      : undefined
                  }
                />
                <MensajeError
                  id="error-acceso-contrasena"
                  mensaje={erroresAcceso.contrasena}
                />
              </Campo>
            </div>

            <div className={estilos.acciones}>
              <Boton
                anchoCompleto
                onClick={ingresar}
                icono={<LogIn size={14} />}
              >
                Iniciar sesión
              </Boton>
            </div>
          </>
        )}

        <Boton
          variante="secundario"
          anchoCompleto
          onClick={volverAElegirRol}
          icono={<ArrowLeft size={14} />}
        >
          Cambiar rol
        </Boton>
      </Tarjeta>
    </PaginaSimple>
  );
}
