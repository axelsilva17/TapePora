"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { mostrarAviso } from "@/lib/avisoFlotante";

const CLAVE_DEMO = "tapeDemo123";

const USUARIOS_PRUEBA = [
  { nombre: "lucia.fernandez", rol: "COE", inicial: "L" },
  { nombre: "marcos.sosa", rol: "Cuadrilla", inicial: "M" },
  { nombre: "ramiro.ojeda", rol: "Vecino", inicial: "R" },
  { nombre: "admin.tapepora", rol: "Admin", inicial: "A" },
];

// navigator.clipboard solo anda en https o localhost. Desde el celu entrando por
// http://192.168... no existe, así que uso el truco viejo: un textarea escondido
// + execCommand("copy"), que sí funciona en http.
async function copiarTexto(texto: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // si falla sigo con el plan B
    }
  }
  const area = document.createElement("textarea");
  area.value = texto;
  area.setAttribute("readonly", "");
  // fuera de la pantalla y con letra 16px para que el iPhone no haga zoom
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.fontSize = "16px";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, texto.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export function UsuariosPrueba() {
  const [copiado, setCopiado] = useState<string | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  async function copiar(id: string, texto: string) {
    if (!(await copiarTexto(texto))) { mostrarAviso("No se pudo copiar. Escribilo a mano: " + texto, "info"); return; }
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
              onClick={() => copiar(u.nombre, u.nombre)}
              aria-label={`Copiar usuario ${u.nombre}`}
              title="Copiar usuario"
            >
              <span className="tp-usuarios-prueba-copiar-icono" aria-hidden="true">
                {copiado === u.nombre ? <Check size={12} /> : <Copy size={12} />}
              </span>
              {copiado === u.nombre ? "¡Copiado!" : "Copiar"}
            </button>
          </li>
        ))}
      </ul>

      <p className="tp-usuarios-prueba-nota">Cada botón copia solo el usuario; la clave se copia desde el chip de arriba.</p>
    </>
  );
}
