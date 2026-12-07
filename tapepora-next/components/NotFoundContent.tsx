import Link from "next/link";

/** Página 404 propia; se muestra aunque no haya sesión. */
export function NotFoundContent() {
  return (
    <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center">
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <p className="mt-2 text-sm text-slate-600">
        La dirección que buscás no existe o fue movida. Podés volver al inicio para seguir navegando.
      </p>
      <Link href="/" className="mt-5 inline-block rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800">
        Volver al inicio
      </Link>
    </div>
  );
}
