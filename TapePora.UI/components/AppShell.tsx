"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import {
  ArrowUpRight,
  Ban,
  ChevronsLeft,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Menu,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { CopilotoOperativo } from "@/components/CopilotoOperativo";
import { useNavegacionVisible } from "@/hooks/useNavegacionVisible";
import { PieDePagina } from "@/components/PieDePagina";
import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { BotonTema } from "@/components/BotonTema";
import type { Rol } from "@/lib/types";

type Seccion = {
  etiqueta: string;
  ruta: string;
  icono: LucideIcon;
  roles?: Rol[];
};

const enlaces: Seccion[] = [
  { etiqueta: "Centro de operaciones", ruta: "/", icono: LayoutDashboard, roles: ["OperadorCoe"] },
  { etiqueta: "Reportes", ruta: "/reportes", icono: MapPin, roles: ["OperadorCoe"] },
  { etiqueta: "Zonas cortadas", ruta: "/zonas-cortadas", icono: Ban, roles: ["OperadorCoe"] },
  { etiqueta: "Tareas y cuadrillas", ruta: "/tareas", icono: ClipboardList, roles: ["OperadorCoe"] },
  { etiqueta: "Panel", ruta: "/admin", icono: LayoutDashboard, roles: ["Administrador"] },
  { etiqueta: "Gestión de Usuarios", ruta: "/usuarios", icono: Users, roles: ["Administrador"] },
  { etiqueta: "Nuevo reporte", ruta: "/nuevo-reporte", icono: MapPin, roles: ["Persona"] },
  { etiqueta: "Mis reportes", ruta: "/reportes/mis", icono: ClipboardList, roles: ["Persona"] },
];

function esEnlaceActivo(ruta: string, pathname: string): boolean {
  return ruta === "/" ? pathname === "/" : pathname === ruta || pathname.startsWith(`${ruta}/`);
}

function BarraLateral({ visible, alAlternarNavegacion }: { visible: boolean; alAlternarNavegacion: () => void }) {
  const pathname = usePathname();
  const { usuario, cerrarSesion } = useAutenticacion();
  const seccionesVisibles = enlaces.filter((seccion) => !seccion.roles || (usuario != null && seccion.roles.includes(usuario.rol)));
  const esVecino = usuario?.rol === "Persona";
  const esAdmin = usuario?.rol === "Administrador";
  const etiquetaContexto = esVecino ? "VECINO" : esAdmin ? "ADMINISTRACIÓN" : "CENTRO DE OPERACIONES";
  const ariaMenu = esVecino ? "Secciones del vecino" : esAdmin ? "Secciones de administración" : "Secciones del centro de operaciones";
  const etiquetaNavegacion = visible ? "Ocultar navegación" : "Mostrar navegación";

  return (
    <aside id="navegacion-principal" className={visible ? "tp-sidebar" : "tp-sidebar tp-oculta"}>
      <div className="tp-encabezado">
        <div className="tp-identidad">
          {/* Logo original TapePora. */}
          <Image className="tp-simbolo" src="/recursos/imagenes/tapepora-logo.svg" alt="" aria-hidden="true" draggable={false} width={36} height={36} unoptimized />
          <span className="tp-marca">TapePora</span>
        </div>
        <button type="button" className="tp-boton-navegacion" onClick={alAlternarNavegacion} aria-expanded={visible} aria-controls="navegacion-principal" aria-label={etiquetaNavegacion} title={etiquetaNavegacion}>
          {visible ? <ChevronsLeft size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </div>

      <div className="tp-perfil"><p className="tp-perfil-rol">{etiquetaContexto}</p></div>

      <nav className="tp-menu" aria-label={ariaMenu}>
        {seccionesVisibles.map(({ etiqueta, ruta, icono: Icono }) => {
          const activo = esEnlaceActivo(ruta, pathname);
          return (
            <Link key={ruta} href={ruta} className={activo ? "tp-nav-item tp-nav-item-activo" : "tp-nav-item"} aria-current={activo ? "page" : undefined}>
              <Icono className="tp-icono" size={18} aria-hidden="true" />
              <span className="tp-etiqueta">{etiqueta}</span>
            </Link>
          );
        })}
        <Link href="/mi-perfil" className={pathname === "/mi-perfil" || pathname.startsWith("/mi-perfil/") ? "tp-nav-item tp-nav-item-activo" : "tp-nav-item"} aria-current={pathname === "/mi-perfil" ? "page" : undefined}>
          <User className="tp-icono" size={18} aria-hidden="true" /><span className="tp-etiqueta">Mi perfil</span>
        </Link>
      </nav>

      <div className="tp-sesion">
        <p className="tp-sesion-nombre">{usuario?.nombreUsuario ?? "Sin sesión iniciada"}</p>
        <BotonTema />
        <button type="button" className="tp-cerrar-sesion" onClick={cerrarSesion}>Cerrar sesión<ArrowUpRight size={14} aria-hidden="true" /></button>
      </div>
    </aside>
  );
}

function Cabecera() {
  const { usuario } = useAutenticacion();
  return <header className="tp-header"><h1 className="tp-titulo">{usuario?.detalle ?? "Centro de Operaciones"}</h1></header>;
}

/** Shell del COE / Administrador + Vecino. */
export function AppShell({ children }: { children: ReactNode }) {
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();
  const { usuario } = useAutenticacion();
  // El copiloto es una herramienta operativa del COE: el administrador no lo usa.
  const mostrarCopiloto = usuario?.rol === "OperadorCoe";

  return (
    <div className="tp-shell">
      <BarraLateral visible={navegacionVisible} alAlternarNavegacion={() => setNavegacionVisible((visible) => !visible)} />
      <div className="tp-area-principal">
        <Cabecera />
        <main className="tp-content">{children}</main>
        <PieDePagina />
      </div>
      {mostrarCopiloto ? <CopilotoOperativo /> : null}
    </div>
  );
}
