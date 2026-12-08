import Link from "next/link";

import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="tp-acciones tp-login-page">
      <LoginForm />
      <p className="tp-login-enlaces">¿No tenés cuenta? <Link href="/registro">Registrarme</Link></p>
      <p className="tp-login-enlaces">¿Olvidaste tu contraseña? <Link href="/recuperar">Recuperar</Link></p>
      <div className="tp-login-enlaces" style={{ marginTop: "1rem" }}>
        <p><strong>Usuarios de prueba</strong> (clave para todos: <code>tapeDemo123</code>):</p>
        <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.1rem" }}>
          <li><code>lucia.fernandez</code> — COE</li>
          <li><code>marcos.sosa</code> — Cuadrilla</li>
          <li><code>ramiro.ojeda</code> — Vecino</li>
          <li><code>admin.tapepora</code> — Administrador</li>
        </ul>
      </div>
    </div>
  );
}
