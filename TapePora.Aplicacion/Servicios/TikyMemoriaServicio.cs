using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Aplicacion.Servicios;

public class TikyMemoriaServicio : ITikyMemoriaServicio
{
    private readonly ITikyMemoriaStore _store;

    public TikyMemoriaServicio(ITikyMemoriaStore store)
    {
        ArgumentNullException.ThrowIfNull(store);
        _store = store;
    }

    public async Task<TikyMemoriaDto?> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        try
        {
            return await _store.mem_save(memoria, ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            // fallback sin memoria: no rompemos la operación llamadora ni inventamos un guardado.
            return null;
        }
    }

    public async Task<TikyMemoriaDto?> mem_update(TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        try { return await _store.mem_update(memoria, ct); } catch (Exception) when (!ct.IsCancellationRequested) { return null; }
    }

    public async Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = 10,
        CancellationToken ct = default)
    {
        try
        {
            return await _store.mem_search(query, scope, type, topicKey, session, topK, ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            // fallback sin memoria: sin contexto recuperado.
            return Array.Empty<TikyMemoriaDto>();
        }
    }
}
