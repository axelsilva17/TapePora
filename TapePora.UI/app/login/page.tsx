import Link from "next/link";

import { LoginForm } from "@/components/LoginForm";
import { UsuariosPrueba } from "@/components/UsuariosPrueba";

export default function LoginPage() {
  return (
    <div className="tp-login-layout">
      <aside className="tp-usuarios-prueba" aria-label="Usuarios de prueba">
        <UsuariosPrueba />
      </aside>
      <div className="tp-login-col">
        <LoginForm />
        <p className="tp-login-enlaces">¿No tenés cuenta? <Link href="/registro">Registrarme</Link></p>
        <p className="tp-login-enlaces">¿Olvidaste tu contraseña? <Link href="/recuperar">Recuperar</Link></p>
      </div>
    </div>
  );
}
