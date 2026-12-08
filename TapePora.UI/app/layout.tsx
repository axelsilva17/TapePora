import type { Metadata } from "next";

import "@fontsource-variable/inter";

import { ContextoAutenticacion } from "@/components/ContextoAutenticacion";
import { ShellSwitcher } from "@/components/ShellSwitcher";

import "./globals.css";

export const metadata: Metadata = {
  title: "TapePora",
  description: "TapePora — migración a Next.js + Tailwind",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="tp-body antialiased">
        <ContextoAutenticacion>
          <ShellSwitcher>{children}</ShellSwitcher>
        </ContextoAutenticacion>
      </body>
    </html>
  );
}
