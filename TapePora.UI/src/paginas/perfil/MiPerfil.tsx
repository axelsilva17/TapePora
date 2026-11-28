import { useEffect, useState, type FormEvent } from "react";
import {
  ClipboardList,
  CloudRain,
  FilePlus2,
  LogOut,
  Map,
  MapPin,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { obtenerCantidadVecinos } from "../../api/usuarios";
import { EncabezadoPagina } from "../../componentes/layout/EncabezadoPagina";
import {
  BannerInfo,
  Boton,
  Campo,
  Entrada,
  Tarjeta,
} from "../../componentes/ui";
import { useAutenticacion } from "../../contexto/ContextoAutenticacion";
import type { Rol, Usuario } from "../../tipos/usuario";
import estilos from "./MiPerfil.module.css";

const ETIQUETAS_ROL: Record<Rol, string> = {
  Persona: "Vecino",
  OperadorCoe: "Operador COE",
  Cuadrilla: "Cuadrilla",
  Administrador: "Administración",
};

const ACENTOS_ROL: Record<Rol, string> = {
  Persona: estilos.acentoPersona,
  OperadorCoe: estilos.acentoOperador,
  Cuadrilla: estilos.acentoCuadrilla,
  Administrador: estilos.acentoAdministrador,
};

type Enlace = {
  etiqueta: string;
  ruta: string;
  icono: LucideIcon;
};

const ENLACES_POR_ROL: Record<Rol, Enlace[]> = {
  Persona: [
    { etiqueta: "Nuevo reporte", ruta: "/nuevo-reporte", icono: FilePlus2 },
    { etiqueta: "Mapa", ruta: "/mapa", icono: Map },
  ],
  OperadorCoe: [
    { etiqueta: "Reportes", ruta: "/reportes", icono: MapPin },
    { etiqueta: "Tareas", ruta: "/tareas", icono: ClipboardList },
  ],
  Administrador: [
    { etiqueta: "Usuarios", ruta: "/usuarios", icono: Users },
    { etiqueta: "Reportes", ruta: "/reportes", icono: MapPin },
    { etiqueta: "Simulador", ruta: "/simulador", icono: CloudRain },
  ],
  Cuadrilla: [
    {
      etiqueta: "Mis tareas",
      ruta: "/cuadrilla/mis-tareas",
      icono: ClipboardList,
    },
  ],
};

function AccesosRapidos({ rol }: { rol: Rol }) {
  return (
    <section className={estilos.bloque} aria-labelledby="perfil-accesos">
      <h3 className={estilos.subtitulo} id="perfil-accesos">
        Accesos de {ETIQUETAS_ROL[rol]}
      </h3>
      <div className={estilos.accesos}>
        {ENLACES_POR_ROL[rol].map(({ etiqueta, ruta, icono: Icono }) => (
          <Boton
            key={ruta}
            to={ruta}
            variante="secundario"
            anchoCompleto
            icono={<Icono size={16} />}
          >
            {etiqueta}
          </Boton>
        ))}
      </div>
    </section>
  );
}

type PreferenciaProps = {
  id: string;
  etiqueta: string;
  descripcion: string;
  activa: boolean;
  alCambiar: (activa: boolean) => void;
};

function PreferenciaLocal({
  id,
  etiqueta,
  descripcion,
  activa,
  alCambiar,
}: PreferenciaProps) {
  return (
    <div className={estilos.preferencia}>
      <input
        id={id}
        type="checkbox"
        checked={activa}
        onChange={(evento) => alCambiar(evento.target.checked)}
      />
      <label htmlFor={id}>
        <span>{etiqueta}</span>
        <span>{descripcion}</span>
      </label>
    </div>
  );
}

type EstadoContador = "cargando" | "listo" | "vacio" | "error";

function ContadorVecinos() {
  const [estado, setEstado] = useState<EstadoContador>("cargando");
  const [cantidad, setCantidad] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    setEstado("cargando");

    obtenerCantidadVecinos()
      .then((valor) => {
        if (!activo) return;
        const total =
          typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
        setCantidad(total);
        setEstado(total > 0 ? "listo" : "vacio");
        setError("");
      })
      .catch((fallo: unknown) => {
        if (!activo) return;
        setError(
          fallo instanceof Error && fallo.message.includes("403")
            ? "No tenés permiso para consultar el total de vecinos registrados."
            : "No se pudo cargar el total de vecinos. Intentá de nuevo.",
        );
        setEstado("error");
      });

    return () => {
      activo = false;
    };
  }, []);

  return (
    <section className={estilos.bloque} aria-labelledby="perfil-vecinos">
      <h3 className={estilos.subtitulo} id="perfil-vecinos">
        Vecinos registrados
      </h3>
      <div className={estilos.panel}>
        {estado === "cargando" ? (
          <p className={estilos.estado} role="status">
            Cargando el total de vecinos registrados...
          </p>
        ) : null}
        {estado === "error" ? (
          <p className={`${estilos.estado} ${estilos.estadoError}`} role="alert">
            {error}
          </p>
        ) : null}
        {estado === "vacio" ? (
          <p className={estilos.estado}>No hay vecinos registrados.</p>
        ) : null}
        {estado === "listo" ? (
          <p className={estilos.contador}>
            <span className={estilos.contadorNumero}>{cantidad}</span>
            <span>
              {cantidad === 1 ? "vecino registrado" : "vecinos registrados"}
            </span>
          </p>
        ) : null}
        <p className={estilos.nota}>
          Dato leído del servidor al abrir esta pantalla.
        </p>
      </div>
    </section>
  );
}

function PreferenciasCoe() {
  const [avisos, setAvisos] = useState(false);
  const [disponible, setDisponible] = useState(false);

  return (
    <section className={estilos.bloque} aria-labelledby="perfil-preferencias-coe">
      <h3 className={estilos.subtitulo} id="perfil-preferencias-coe">
        Preferencias de trabajo
      </h3>
      <p className={estilos.textoSecundario}>
        Estas opciones solo cambian esta pantalla; no se guardan en el servidor.
      </p>
      <div className={estilos.preferencias}>
        <PreferenciaLocal
          id="coe-avisos-reportes"
          etiqueta="Avisos de nuevos reportes"
          descripcion="Preferencia local, sin notificaciones reales."
          activa={avisos}
          alCambiar={setAvisos}
        />
        <PreferenciaLocal
          id="coe-disponibilidad"
          etiqueta="Disponible para tareas"
          descripcion="Preferencia local, sin cambios en el servidor."
          activa={disponible}
          alCambiar={setDisponible}
        />
      </div>
    </section>
  );
}

function PreferenciasAdministrador() {
  const [resumen, setResumen] = useState(false);
  const [avisosUsuarios, setAvisosUsuarios] = useState(false);

  return (
    <section className={estilos.bloque} aria-labelledby="perfil-preferencias-admin">
      <h3 className={estilos.subtitulo} id="perfil-preferencias-admin">
        Preferencias de administración
      </h3>
      <p className={estilos.textoSecundario}>
        Estas opciones solo cambian esta pantalla; no se guardan en el servidor.
      </p>
      <div className={estilos.preferencias}>
        <PreferenciaLocal
          id="admin-resumen"
          etiqueta="Resumen de actividad"
          descripcion="Preferencia local, sin resúmenes reales."
          activa={resumen}
          alCambiar={setResumen}
        />
        <PreferenciaLocal
          id="admin-usuarios"
          etiqueta="Avisos de nuevos usuarios"
          descripcion="Preferencia local, sin notificaciones reales."
          activa={avisosUsuarios}
          alCambiar={setAvisosUsuarios}
        />
      </div>
    </section>
  );
}

function VistaPersona({ usuario }: { usuario: Usuario }) {
  const [nombreVisible, setNombreVisible] = useState("");
  const [nombreUsuario, setNombreUsuario] = useState(usuario.nombreUsuario);
  const [contrasena, setContrasena] = useState("");
  const [estadoLocal, setEstadoLocal] = useState("");

  const guardarLocal = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setEstadoLocal(
      "Los cambios quedaron solo en esta pantalla. No se guardaron en el servidor.",
    );
  };

  return (
    <>
      <AccesosRapidos rol="Persona" />
      <section className={estilos.bloque} aria-labelledby="perfil-datos-persona">
        <h3 className={estilos.subtitulo} id="perfil-datos-persona">
          Datos de la cuenta
        </h3>
        <p className={estilos.textoSecundario}>
          La sesión no incluye un nombre visible distinto del usuario de acceso.
        </p>
        <form className={estilos.formulario} onSubmit={guardarLocal}>
          <Campo etiqueta="Nombre visible" htmlFor="perfil-nombre-visible">
            <Entrada
              id="perfil-nombre-visible"
              value={nombreVisible}
              onChange={(evento) => setNombreVisible(evento.target.value)}
              placeholder="No disponible en la sesión"
              autoComplete="name"
            />
          </Campo>
          <Campo etiqueta="Usuario" htmlFor="perfil-usuario">
            <Entrada
              id="perfil-usuario"
              value={nombreUsuario}
              onChange={(evento) => setNombreUsuario(evento.target.value)}
              autoComplete="username"
            />
          </Campo>
          <Campo etiqueta="Nueva contraseña" htmlFor="perfil-contrasena">
            <Entrada
              id="perfil-contrasena"
              type="password"
              value={contrasena}
              onChange={(evento) => setContrasena(evento.target.value)}
              placeholder="Sin cambios"
              autoComplete="new-password"
            />
          </Campo>
          <div className={estilos.formularioAcciones}>
            <Boton type="submit">Guardar (solo local)</Boton>
            {estadoLocal ? (
              <p className={estilos.estadoLocal} role="status">
                {estadoLocal}
              </p>
            ) : null}
          </div>
        </form>
      </section>
    </>
  );
}

function VistaOperadorCoe() {
  return (
    <>
      <AccesosRapidos rol="OperadorCoe" />
      <ContadorVecinos />
      <PreferenciasCoe />
    </>
  );
}

function VistaAdministrador() {
  return (
    <>
      <AccesosRapidos rol="Administrador" />
      <ContadorVecinos />
      <PreferenciasAdministrador />
    </>
  );
}

function VistaCuadrilla() {
  const [disponible, setDisponible] = useState(false);

  return (
    <>
      <AccesosRapidos rol="Cuadrilla" />
      <section className={estilos.bloque} aria-labelledby="perfil-cuadrilla">
        <h3 className={estilos.subtitulo} id="perfil-cuadrilla">
          Datos de la cuadrilla
        </h3>
        <p className={estilos.estado}>
          No hay datos de cuadrilla en la sesión. La sesión no incluye nombre ni
          identificador de cuadrilla.
        </p>
      </section>
      <section className={estilos.bloque} aria-labelledby="perfil-disponibilidad">
        <h3 className={estilos.subtitulo} id="perfil-disponibilidad">
          Disponibilidad
        </h3>
        <p className={estilos.textoSecundario}>
          Esta opción solo cambia esta pantalla; no se guarda en el servidor.
        </p>
        <div className={estilos.preferencias}>
          <PreferenciaLocal
            id="cuadrilla-disponibilidad"
            etiqueta="Disponible para tareas"
            descripcion="Preferencia local, sin cambios en el servidor."
            activa={disponible}
            alCambiar={setDisponible}
          />
        </div>
      </section>
    </>
  );
}

function ContenidoPorRol({ usuario }: { usuario: Usuario }) {
  switch (usuario.rol) {
    case "Persona":
      return <VistaPersona usuario={usuario} />;
    case "OperadorCoe":
      return <VistaOperadorCoe />;
    case "Administrador":
      return <VistaAdministrador />;
    case "Cuadrilla":
      return <VistaCuadrilla />;
    default:
      return null;
  }
}

export function MiPerfil() {
  const { usuario, cerrarSesion } = useAutenticacion();
  const navigate = useNavigate();

  if (!usuario) {
    return (
      <>
        <EncabezadoPagina titulo="Mi perfil" />
        <Tarjeta className={estilos.tarjeta}>
          <h2 className={estilos.subtitulo}>Sin sesión iniciada</h2>
          <p className={estilos.textoSecundario}>
            No hay datos de perfil disponibles. Iniciá sesión para ver tu perfil.
          </p>
          <Boton to="/login">Ir al inicio de sesión</Boton>
        </Tarjeta>
      </>
    );
  }

  const salir = () => {
    cerrarSesion();
    navigate("/login", { replace: true });
  };

  const inicial = usuario.nombreUsuario.trim().charAt(0).toUpperCase() || "?";

  return (
    <>
      <EncabezadoPagina
        titulo="Mi perfil"
        descripcion="Datos de tu sesión y accesos según tu rol."
      />

      <BannerInfo titulo="Cambios locales">
        Los cambios de perfil, contraseña y preferencias de esta pantalla solo
        quedan mientras la pantalla está abierta. No se guardan en el servidor.
      </BannerInfo>

      <div className={estilos.rejilla}>
        <Tarjeta
          className={`${estilos.tarjeta} ${estilos.tarjetaIdentidad} ${ACENTOS_ROL[usuario.rol]} ${estilos.aparecerUno}`}
        >
          <div className={estilos.identidad}>
            <div className={estilos.avatar} aria-hidden="true">
              {inicial}
            </div>
            <div>
              <h2 className={estilos.nombre}>{usuario.nombreUsuario}</h2>
              <p className={estilos.detalle}>{usuario.detalle}</p>
            </div>
          </div>
          <div className={estilos.etiquetas}>
            <span className={estilos.pillRol}>{ETIQUETAS_ROL[usuario.rol]}</span>
            <span className={estilos.pillSesion}>Sesión activa</span>
          </div>
        </Tarjeta>

        <Tarjeta className={`${estilos.tarjeta} ${estilos.aparecerDos}`}>
          <h2 className={estilos.subtitulo}>Datos de la cuenta</h2>
          <dl className={estilos.datos}>
            <div className={estilos.dato}>
              <dt>Usuario</dt>
              <dd>{usuario.nombreUsuario}</dd>
            </div>
            <div className={estilos.dato}>
              <dt>Rol</dt>
              <dd>{ETIQUETAS_ROL[usuario.rol]}</dd>
            </div>
            <div className={estilos.dato}>
              <dt>Identificador (Guid)</dt>
              <dd className={estilos.guid}>{usuario.id}</dd>
            </div>
          </dl>
          <Boton
            variante="secundario"
            icono={<LogOut size={16} />}
            onClick={salir}
          >
            Cerrar sesión
          </Boton>
        </Tarjeta>
      </div>

      <Tarjeta
        className={`${estilos.tarjeta} ${estilos.tarjetaRol} ${ACENTOS_ROL[usuario.rol]} ${estilos.aparecerTres}`}
      >
        <div className={estilos.cabeceraRol}>
          <span className={estilos.iconoRol} aria-hidden="true">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h2 className={estilos.subtitulo}>
              Sección de {ETIQUETAS_ROL[usuario.rol]}
            </h2>
            <p className={estilos.textoSecundario}>
              Accesos y ajustes disponibles para tu rol.
            </p>
          </div>
        </div>
        <ContenidoPorRol usuario={usuario} />
      </Tarjeta>
    </>
  );
}
