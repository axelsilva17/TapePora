import type { Metadata } from "next";

// Nunito para el texto (redondeada y fácil de leer) y Fredoka para los títulos (con onda, como Tiky)
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";

import { ContextoAutenticacion } from "@/components/ContextoAutenticacion";
import { ShellSwitcher } from "@/components/ShellSwitcher";
import { AvisosFlotantes } from "@/components/AvisosFlotantes";

import "./globals.css";

export const metadata: Metadata = {
  title: "TapePora",
  description: "TapePora — migración a Next.js + Tailwind",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el script de abajo le pone data-tema antes de que cargue React
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* pongo el tema guardado antes de pintar, así no se ve un flash en claro */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("tp-tema")==="oscuro")document.documentElement.dataset.tema="oscuro"}catch(e){}`,
          }}
        />
      </head>
      <body className="tp-body antialiased">
        <ContextoAutenticacion>
          <ShellSwitcher>{children}</ShellSwitcher>
        </ContextoAutenticacion>
        <AvisosFlotantes />
      </body>
    </html>
  );
}
