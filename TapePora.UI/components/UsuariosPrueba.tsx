"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const CLAVE_DEMO = "tapeDemo123";

const USUARIOS_PRUEBA = [
  { nombre: "lucia.fernandez", rol: "COE", inicial: "L" },
  { nombre: "marcos.sosa", rol: "Cuadrilla", inicial: "M" },
  { nombre: "ramiro.ojeda", rol: "Vecino", inicial: "R" },
  { nombre: "admin.tapepora", rol: "Admin", inicial: "A" },
];

export function UsuariosPrueba() {
  const [copiado, setCopiado] = useState<string | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  async function copiar(id: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // portapapeles no disponible (contexto inseguro): se marca igual para dar feedback
    }
    setCopiado(id);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setCopiado(null), 3500);
  }

  return (
    <>
      <p className="tp-usuarios-prueba-titulo">
        <span>Usuarios de prueba</span>
        <button
          type="button"
          className="tp-usuarios-prueba-clave"
          onClick={() => copiar("clave", CLAVE_DEMO)}
          aria-label="Copiar clave de prueba"
          title="Copiar clave"
        >
          <span className="tp-usuarios-prueba-copiar-icono" aria-hidden="true">
            {copiado === "clave" ? <Check size={12} /> : <Copy size={12} />}
          </span>
          {copiado === "clave" ? "¡Copiado!" : <>Clave: <code>{CLAVE_DEMO}</code></>}
        </button>
      </p>

      <ul className="tp-usuarios-prueba-lista">
        {USUARIOS_PRUEBA.map((u) => (
          <li key={u.nombre} className="tp-usuarios-prueba-item">
            <span className="tp-usuarios-prueba-avatar" aria-hidden="true">{u.inicial}</span>
            <span className="tp-usuarios-prueba-nombre">{u.nombre}</span>
            <span className="tp-usuarios-prueba-rol">{u.rol}</span>
            <button
              type="button"
              className="tp-usuarios-prueba-boton"
              onClick={() => copiar(u.nombre, `${u.nombre} / ${CLAVE_DEMO}`)}
              aria-label={`Copiar usuario y contraseña de ${u.nombre}`}
              title="Copiar usuario y contraseña"
            >
              <span className="tp-usuarios-prueba-copiar-icono" aria-hidden="true">
                {copiado === u.nombre ? <Check size={12} /> : <Copy size={12} />}
              </span>
              {copiado === u.nombre ? "¡Copiado!" : "Copiar"}
            </button>
          </li>
        ))}
      </ul>

      <p className="tp-usuarios-prueba-nota">Cuentas de demostración: el botón copia el usuario y la clave juntos.</p>
    </>
  );
}
