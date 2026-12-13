"use client";

import { useCallback, useRef, useState } from "react";

import { useRefrescoEnVivo } from "@/hooks/useRefrescoEnVivo";
import { avisarCambio } from "@/lib/avisos";
import { etiquetaSeguimiento, noticeForTareaEstado, type StatusNotice } from "@/lib/seguimiento";
import type { Reporte } from "@/lib/types";

/** Shared notice region: announced politely and dismissible with a real button. */
export function NoticeList({ notices, onDismiss }: { notices: StatusNotice[]; onDismiss: (key: string) => void }) {
  // The live region is always mounted: screen readers skip a region that appears together with its first message.
  return (
    <div role="status" aria-live="polite" className="space-y-2" data-notices={notices.length}>
      {notices.map((notice) => (
        <div key={notice.key} className="flex items-start justify-between gap-3 rounded-md border border-[var(--color-menta)] bg-white px-4 py-3 text-sm text-slate-900 shadow-sm">
          <p>{notice.message}</p>
          <button type="button" onClick={() => onDismiss(notice.key)} aria-label={`Descartar aviso: ${notice.message}`} className="shrink-0 rounded-md border border-[var(--color-menta)] px-2 py-1 text-xs hover:bg-slate-100">Descartar</button>
        </div>
      ))}
    </div>
  );
}

interface SeguimientoEnVivoProps {
  reporteId: string;
  /** Server-rendered value: stays on screen until the first successful refresh. */
  seguimiento: string;
  /** Task state rendered by the server, used as the baseline so a flip before the first tick is still announced. */
  estadoInicial: string | null;
  reporteReferencia: string;
}

/**
 * Live seguimiento for one reporte: refreshes silently and announces the
 * task state changes the user cares about.
 */
export default function SeguimientoReporteEnVivo({ reporteId, seguimiento, estadoInicial, reporteReferencia }: SeguimientoEnVivoProps) {
  const [label, setLabel] = useState(seguimiento);
  const [notices, setNotices] = useState<StatusNotice[]>([]);
  const knownState = useRef<string | null>(estadoInicial);

  const refresh = useCallback(async () => {
    const respuesta = await fetch(`/api/reportes/${reporteId}`, { credentials: "include" });
    if (!respuesta.ok) return; // Silent: keep the last known value.
    const datos: unknown = await respuesta.json();
    // A payload without a reporte shape is not a state change.
    if (datos === null || typeof datos !== "object" || Array.isArray(datos)) return;
    const reporte = datos as Reporte;
    if (typeof reporte.id !== "string" || typeof reporte.estado !== "string") return;
    // Without the field we cannot tell "no task" from an incomplete payload: keep what we show.
    if (!("tareaEstado" in reporte)) return;
    const nextState = reporte.tareaEstado ?? null;

    setLabel(etiquetaSeguimiento(reporte));
    if (knownState.current === nextState) return;
    knownState.current = nextState;

    const aviso = noticeForTareaEstado(reporteId, nextState, reporteReferencia);
    if (!aviso) return;
    // Tone, vibration and (when backgrounded) a system notification, same as the list.
    avisarCambio("TapePora", aviso.message);
    setNotices((actuales) => (actuales.some((n) => n.key === aviso.key) ? actuales : [...actuales, aviso]));
  }, [reporteId, reporteReferencia]);

  useRefrescoEnVivo(refresh, 15_000, { enSegundoPlano: true });

  const dismissNotice = (key: string) => setNotices((actuales) => actuales.filter((n) => n.key !== key));

  return (
    <>
      <span className="mt-1 block">{label}</span>
      <NoticeList notices={notices} onDismiss={dismissNotice} />
    </>
  );
}

