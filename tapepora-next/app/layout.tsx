import type { Metadata } from "next";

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
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <ContextoAutenticacion>
          <ShellSwitcher>{children}</ShellSwitcher>
        </ContextoAutenticacion>
      </body>
    </html>
  );
}
