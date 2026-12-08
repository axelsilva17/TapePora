import Link from "next/link";

import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="tp-acciones tp-login-page">
      <LoginForm />
      <p className="tp-login-enlaces">¿No tenés cuenta? <Link href="/registro">Registrarme</Link></p>
      <p className="tp-login-enlaces">¿Olvidaste tu contraseña? <Link href="/recuperar">Recuperar</Link></p>
    </div>
  );
}
