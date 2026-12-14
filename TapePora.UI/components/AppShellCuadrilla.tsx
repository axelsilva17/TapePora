"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { ArrowUpRight, ChevronsLeft, Menu } from "lucide-react";

import { PieDePagina } from "@/components/PieDePagina";
import { useNavegacionVisible } from "@/hooks/useNavegacionVisible";
import { useAutenticacion } from "@/components/ContextoAutenticacion";
import { BotonTema } from "@/components/BotonTema";

const enlaces = [
  { href: "/cuadrilla/mis-tareas", etiqueta: "Mis tareas" },
  { href: "/cuadrilla/mi-perfil", etiqueta: "Mi perfil" },
];

function esEnlaceActivo(ruta: string, pathname: string): boolean {
  if (ruta === "/cuadrilla/mis-tareas") return pathname === ruta || pathname === "/cuadrilla" || pathname.startsWith("/cuadrilla/tareas");
  return pathname === ruta;
}

/** Shell de Cuadrilla. */
export function AppShellCuadrilla({ children }: { children: ReactNode }) {
  const [navegacionVisible, setNavegacionVisible] = useNavegacionVisible();
  const pathname = usePathname();
  const { usuario, cerrarSesion } = useAutenticacion();
  const etiquetaNavegacion = navegacionVisible ? "Ocultar navegación" : "Mostrar navegación";

  return (
    <div className="tp-shell">
      <aside id="navegacion-cuadrilla" className={navegacionVisible ? "tp-sidebar" : "tp-sidebar tp-oculta"}>
        <div className="tp-encabezado">
          <div className="tp-identidad">
            <Image className="tp-simbolo" src="/recursos/imagenes/tapepora-logo.svg" alt="" aria-hidden="true" draggable={false} width={36} height={36} unoptimized />
            <span className="tp-marca">TapePora</span>
          </div>
          <button type="button" className="tp-boton-navegacion" onClick={() => setNavegacionVisible((visible) => !visible)} aria-expanded={navegacionVisible} aria-controls="navegacion-cuadrilla" aria-label={etiquetaNavegacion} title={etiquetaNavegacion}>
            {navegacionVisible ? <ChevronsLeft size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>

        <div className="tp-perfil"><p className="tp-perfil-rol">CUADRILLA</p></div>
        <nav className="tp-menu" aria-label="Secciones de la cuadrilla">
          {enlaces.map(({ href, etiqueta }) => {
            const activo = esEnlaceActivo(href, pathname);
            return <Link key={href} href={href} className={activo ? "tp-nav-item tp-nav-item-activo" : "tp-nav-item"} aria-current={activo ? "page" : undefined}>{etiqueta}</Link>;
          })}
        </nav>

        <div className="tp-sesion">
          <p className="tp-sesion-nombre">{usuario?.nombreUsuario ?? "Sin sesión iniciada"}</p>
          <BotonTema />
          <button type="button" className="tp-cerrar-sesion" onClick={cerrarSesion}>Cerrar sesión<ArrowUpRight size={14} aria-hidden="true" /></button>
        </div>
      </aside>

      <div className="tp-area-principal">
        <header className="tp-header tp-header-cuadrilla"><h1 className="tp-titulo">{usuario?.detalle ?? "Cuadrilla"}</h1></header>
        <main className="tp-content tp-content-cuadrilla">{children}</main>
        <PieDePagina />
      </div>
    </div>
  );
}
