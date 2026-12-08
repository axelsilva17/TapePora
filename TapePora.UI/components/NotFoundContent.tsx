import Link from "next/link";

export type Idioma = "es" | "en";

const mensajes: Record<Idioma, { titulo: string; descripcion: string; volver: string }> = {
  es: {
    titulo: "Página no encontrada",
    descripcion: "La dirección que buscás no existe o fue movida. Podés volver al inicio para seguir navegando.",
    volver: "Volver al inicio",
  },
  en: {
    titulo: "Page not found",
    descripcion: "The address you are looking for does not exist or has moved. You can return home to keep browsing.",
    volver: "Back home",
  },
};

/** Página 404 propia; se muestra aunque no haya sesión. */
export function NotFoundContent({ idioma = "es" }: { idioma?: Idioma }) {
  const t = mensajes[idioma] ?? mensajes.es;

  return (
    <div className="mx-auto max-w-md rounded-lg border border-[var(--color-menta)] bg-white p-8 text-center">
      <h1 className="text-2xl font-semibold">{t.titulo}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.descripcion}</p>
      <Link href="/" className="tp-boton tp-boton-primario mt-5">
        {t.volver}
      </Link>
    </div>
  );
}
