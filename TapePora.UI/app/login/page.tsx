import Link from "next/link";

import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="tp-acciones tp-login-page">
      <LoginForm />
      <p className="tp-login-enlaces">¿No tenés cuenta? <Link href="/registro">Registrarme</Link></p>
      <p className="tp-login-enlaces">¿Olvidaste tu contraseña? <Link href="/recuperar">Recuperar</Link></p>
      <div className="tp-usuarios-prueba" aria-label="Usuarios de prueba">
        <p className="tp-usuarios-prueba-titulo">
          <span>Usuarios de prueba</span>
          <span className="tp-usuarios-prueba-clave">Clave: <code>tapeDemo123</code></span>
        </p>
        <ul className="tp-usuarios-prueba-lista">
          <li className="tp-usuarios-prueba-item">
            <span className="tp-usuarios-prueba-avatar" aria-hidden="true">L</span>
            <span className="tp-usuarios-prueba-nombre">lucia.fernandez</span>
            <span className="tp-usuarios-prueba-rol">COE</span>
          </li>
          <li className="tp-usuarios-prueba-item">
            <span className="tp-usuarios-prueba-avatar" aria-hidden="true">M</span>
            <span className="tp-usuarios-prueba-nombre">marcos.sosa</span>
            <span className="tp-usuarios-prueba-rol">Cuadrilla</span>
          </li>
          <li className="tp-usuarios-prueba-item">
            <span className="tp-usuarios-prueba-avatar" aria-hidden="true">R</span>
            <span className="tp-usuarios-prueba-nombre">ramiro.ojeda</span>
            <span className="tp-usuarios-prueba-rol">Vecino</span>
          </li>
          <li className="tp-usuarios-prueba-item">
            <span className="tp-usuarios-prueba-avatar" aria-hidden="true">A</span>
            <span className="tp-usuarios-prueba-nombre">admin.tapepora</span>
            <span className="tp-usuarios-prueba-rol">Admin</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
