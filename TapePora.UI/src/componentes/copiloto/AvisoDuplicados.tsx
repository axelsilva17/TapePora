// Aviso del COPILOTO arriba de la tabla de reportes del COE:
// "3 reportes parecen del mismo lugar (R-004, R-005, R-007)".
// Solo AVISA: no borra ni junta nada. El operador decide qué hacer.

import { useEffect, useState } from "react";

// la función que pide los duplicados al backend y su tipo
import { obtenerDuplicados, type GrupoDuplicados } from "../../api/copiloto";
// la función de Axel que convierte 4 → "R-004" (así coincide con su tabla)
import { numeroReporte } from "../../api/reportes";
import estilos from "./AvisoDuplicados.module.css";

export function AvisoDuplicados() {
  // los grupos que encontró el copiloto (arranca vacía)
  const [grupos, setGrupos] = useState<GrupoDuplicados[]>([]);

  // al abrir la pantalla pido los duplicados UNA vez (useEffect con [] al final, como un Load)
  useEffect(() => {
    obtenerDuplicados()
      .then((lista) => setGrupos(lista))
      // si falla, no muestro el aviso (la tabla de reportes sigue andando igual)
      .catch(() => setGrupos([]));
  }, []);

  // si no hay duplicados, no muestro nada (return null = "no dibujo nada")
  if (grupos.length === 0) {
    return null;
  }

  // función chiquita para mostrar solo la hora: "14:05"
  const hora = (fecha: string) =>
    new Date(fecha).toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    // <aside> = un bloque "al costado" del contenido principal (un aviso, una nota)
    <aside className={estilos.aviso}>
      <p className={estilos.titulo}>
        ✨ Copiloto: posibles reportes duplicados
      </p>

      <ul className={estilos.lista}>
        {/* un renglón por cada grupo */}
        {grupos.map((grupo) => (
          // key: uso el id del primer reporte del grupo (nunca se repite entre grupos)
          <li key={grupo.reportes[0].id}>
            <strong>{grupo.mensaje}</strong>{" "}
            {/* los números de los reportes separados por coma: R-004, R-005, R-007.
                .map transforma cada reporte en su número y .join los une con ", " */}
            ({grupo.reportes.map((r) => numeroReporte(r.numero)).join(", ")})
            {" · "}
            entre las {hora(grupo.desde)} y las {hora(grupo.hasta)}
          </li>
        ))}
      </ul>

      {/* aclaración: la IA/copiloto sugiere, la persona decide */}
      <p className={estilos.nota}>
        Es una sugerencia: revisalos antes de crear tareas.
      </p>
    </aside>
  );
}
