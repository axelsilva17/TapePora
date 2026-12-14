import Link from "next/link";

import { Gota } from "@/components/Gota";

// Cuando una lista está vacía muestro a Tiky flotando con un texto amable
// y, si hace falta, un botón que te lleva a donde podés hacer algo.
export function EstadoVacio({
  titulo,
  texto,
  accion,
}: {
  titulo: string;
  texto: string;
  accion?: { texto: string; href: string };
}) {
  return (
    <div className="tp-vacio rounded-lg border border-dashed border-[var(--color-menta)] bg-white">
      <Gota estado="reposo" className="tp-vacio-tiky" />
      <p className="tp-vacio-titulo">{titulo}</p>
      <p className="tp-vacio-texto">{texto}</p>
      {accion && (
        <Link href={accion.href} className="tp-boton tp-boton-primario">
          {accion.texto}
        </Link>
      )}
    </div>
  );
}
