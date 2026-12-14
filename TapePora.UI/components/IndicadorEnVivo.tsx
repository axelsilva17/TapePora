"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

// Cuánto hace que se actualizó, dicho como lo diría una persona
function haceCuanto(desde: Date | null, ahora: number): string {
  if (!desde) return "recién";
  const segundos = Math.max(0, Math.round((ahora - desde.getTime()) / 1000));
  if (segundos < 5) return "recién";
  if (segundos < 60) return `hace ${segundos} s`;
  const minutos = Math.round(segundos / 60);
  return `hace ${minutos} min`;
}

/**
 * Pastilla "En vivo" con un punto que late. Reemplaza al "Sin actualizar todavía":
 * deja claro que la lista se actualiza sola cada 10 segundos.
 */
export function IndicadorEnVivo({
  ultimaActualizacion,
  refrescando = false,
  caido = false,
  alRefrescar,
}: {
  ultimaActualizacion: Date | null;
  refrescando?: boolean;
  caido?: boolean;
  alRefrescar?: () => void;
}) {
  // un reloj propio para que el "hace X s" vaya cambiando
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const clase = ["tp-en-vivo", caido ? "tp-en-vivo-caido" : "", refrescando ? "tp-en-vivo-actualizando" : ""].filter(Boolean).join(" ");
  const texto = caido ? "Sin conexión" : refrescando ? "Actualizando…" : `En vivo · ${haceCuanto(ultimaActualizacion, ahora)}`;

  return (
    <span className={clase} title="La lista se actualiza sola cada 10 segundos">
      <span className="tp-en-vivo-punto" aria-hidden="true" />
      {/* aria-live solo en los cambios importantes, no en cada segundo */}
      <span>{texto}</span>
      {alRefrescar && (
        <button type="button" className="tp-en-vivo-boton" onClick={alRefrescar} disabled={refrescando} aria-label="Actualizar ahora" title="Actualizar ahora">
          <RefreshCw size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
