import Link from "next/link";

export default function HomePage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">TapePora</h1>
      <p className="max-w-prose text-slate-600">
        App fullstack en Next.js + TypeScript + Tailwind. La versión actual con todas las
        pantallas sigue disponible en <code className="rounded bg-slate-200 px-1">TapePora.UI</code>.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/reportes" className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800">
          Ver reportes
        </Link>
        <Link href="/reportes" className="rounded-md border border-slate-300 px-4 py-2 hover:bg-slate-100">
          Buscar reporte
        </Link>
      </div>
    </section>
  );
}
