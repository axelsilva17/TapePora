"use client";

import { useState } from "react";

interface TikyMemoria { id: string; title: string; content: string; type?: string | null; topicKey?: string | null; topic_key?: string | null; scope?: string | null; session?: string | null; createdAt?: string | null; created_at?: string | null; updatedAt?: string | null; updated_at?: string | null }

/** `mem_search` sobre memoria backend TikyMemoria. */
export function TikyMemoriaPanel({ visible }: { visible: boolean }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("");
  const [type, setType] = useState("");
  const [topicKey, setTopicKey] = useState("");
  const [session, setSession] = useState("");
  const [topK, setTopK] = useState(10);
  const [resultados, setResultados] = useState<TikyMemoria[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [buscado, setBuscado] = useState(false);
  // mem_save
  const [saveTitle, setSaveTitle] = useState("");
  const [saveContent, setSaveContent] = useState("");
  const [saveType, setSaveType] = useState("");
  const [saveTopicKey, setSaveTopicKey] = useState("");
  const [saveScope, setSaveScope] = useState("");
  const [saveSession, setSaveSession] = useState("");
  const [saveId, setSaveId] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [saveMensaje, setSaveMensaje] = useState<string | null>(null);

  async function guardarMemoria() {
    if (!saveTitle.trim() || !saveContent.trim()) { setSaveMensaje("Título y contenido son obligatorios."); return; }
    setGuardando(true); setSaveMensaje(null);
    try {
      const respuesta = await fetch("/api/copiloto/tiky-memoria", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ title: saveTitle.trim(), content: saveContent, type: saveType.trim() || null, topicKey: saveTopicKey.trim() || null, scope: saveScope.trim() || null, session: saveSession.trim() || null }) }); if (!respuesta.ok) throw new Error();
      setSaveTitle(""); setSaveContent(""); setSaveMensaje("Memoria guardada."); if (buscado) await buscar();
    } catch { setSaveMensaje("No se pudo guardar memoria."); } finally { setGuardando(false); }
  }

  async function actualizarMemoria() {
    if (!saveId.trim()) { setSaveMensaje("id es obligatorio para mem_update."); return; }
    if (!saveTitle.trim()) { setSaveMensaje("title es obligatorio."); return; }
    setGuardando(true); setSaveMensaje(null);
    try {
      const respuesta = await fetch("/api/copiloto/tiky-memoria/update", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ id: saveId.trim(), title: saveTitle.trim(), content: saveContent, type: saveType.trim() || null, topicKey: saveTopicKey.trim() || null, scope: saveScope.trim() || null, session: saveSession.trim() || null }) }); if (!respuesta.ok) throw new Error(); setSaveMensaje("Memoria actualizada."); if (buscado) await buscar();
    } catch { setSaveMensaje("No se pudo actualizar memoria."); } finally { setGuardando(false); }
  }

  async function buscar() {
    setCargando(true); setError(false);
    try {
      const params = new URLSearchParams({ top_k: String(topK) }); if (query.trim()) params.set("query", query.trim()); if (scope.trim()) params.set("scope", scope.trim()); if (type.trim()) params.set("type", type.trim()); if (topicKey.trim()) params.set("topic_key", topicKey.trim()); if (session.trim()) params.set("session", session.trim());
      const respuesta = await fetch(`/api/copiloto/tiky-memoria/buscar?${params}`, { credentials: "include" }); if (!respuesta.ok) throw new Error(); const lista = (await respuesta.json()) as TikyMemoria[]; setResultados(Array.isArray(lista) ? lista : []); setBuscado(true);
    } catch { setError(true); } finally { setCargando(false); }
  }

  if (!visible) return null;

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-md border border-slate-200 p-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">mem_save / mem_update</h4>
        <input value={saveId} onChange={(e) => setSaveId(e.target.value)} placeholder="id (mem_update)" className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs" />
        <input value={saveTitle} onChange={(e) => setSaveTitle(e.target.value)} placeholder="title *" className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm" />
        <textarea value={saveContent} onChange={(e) => setSaveContent(e.target.value)} placeholder="content *" rows={3} className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <input value={saveType} onChange={(e) => setSaveType(e.target.value)} placeholder="type" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={saveTopicKey} onChange={(e) => setSaveTopicKey(e.target.value)} placeholder="topic_key" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={saveScope} onChange={(e) => setSaveScope(e.target.value)} placeholder="scope" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={saveSession} onChange={(e) => setSaveSession(e.target.value)} placeholder="session" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void guardarMemoria()} disabled={guardando} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-60">mem_save</button>
          <button type="button" onClick={() => void actualizarMemoria()} disabled={guardando} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-60">mem_update</button>
        </div>
        {saveMensaje && <p className="text-xs text-slate-500" role="status">{saveMensaje}</p>}
      </div>

      <div className="space-y-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en memoria…" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" onKeyDown={(e) => { if (e.key === "Enter") void buscar(); }} />
        <div className="grid grid-cols-2 gap-2">
          <input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="scope" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={type} onChange={(e) => setType(e.target.value)} placeholder="type" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={topicKey} onChange={(e) => setTopicKey(e.target.value)} placeholder="topic_key" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
          <input value={session} onChange={(e) => setSession(e.target.value)} placeholder="session" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
        </div>
        <div className="flex items-center gap-2"><label className="text-xs text-slate-500">top_k <input type="number" min={1} value={topK} onChange={(e) => setTopK(Number(e.target.value))} className="ml-1 w-16 rounded-md border border-slate-300 px-1 py-0.5" /></label><button type="button" onClick={() => void buscar()} disabled={cargando} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-60">Buscar</button></div>
      </div>

      {cargando ? <p className="text-sm text-slate-500">Buscando…</p> : error ? <p className="text-sm text-red-700" role="alert">No se pudo buscar memoria.</p> : buscado && resultados.length === 0 ? <p className="text-sm text-slate-500">Sin resultados.</p> : resultados.length > 0 ? (
        <ul className="space-y-2">
          {resultados.map((m, i) => (
            <li key={m.id || i} className="rounded-md border border-slate-200 p-2 text-sm">
              <p className="font-medium">{m.title}</p><p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{m.content}</p>
              <p className="mt-1 text-xs text-slate-400">{[m.type, m.topicKey ?? m.topic_key, m.scope, m.session, m.id].filter(Boolean).join(" · ")}</p>
              <p className="text-xs text-slate-400">creado {m.createdAt ?? m.created_at ?? "—"} · actualizado {m.updatedAt ?? m.updated_at ?? "—"}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
