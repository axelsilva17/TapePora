import Link from "next/link";

import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="space-y-4">
      <LoginForm />
      <p className="mx-auto max-w-sm text-center text-sm text-slate-600">
        ¿No tenés cuenta?{" "}<Link href="/registro" className="underline hover:text-slate-900">Registrarme</Link>
      </p>
      <p className="mx-auto max-w-sm text-center text-sm text-slate-600">
        ¿Olvidaste tu contraseña?{" "}<Link href="/recuperar" className="underline hover:text-slate-900">Recuperar</Link>
      </p>
    </div>
  );
}
