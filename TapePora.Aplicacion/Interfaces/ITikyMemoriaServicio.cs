using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Memoria persistida de Tiky, tipo Engram, en SQLite separado (<c>tiky-memory.db</c>).
/// mem_save + mem_search. Fallback sin memoria: si la memoria falla, no rompe a quien llama.
/// Sin EF, sin la DB principal, sin auth nuevo, sin rutas nuevas que toquen lo existente.
/// </summary>
public interface ITikyMemoriaServicio
{
    /// <summary>
    /// mem_save: upsert por <c>topic_key</c>. Guarda title/content/type/topic_key/scope/session.
    /// Devuelve el registro guardado, o null si la memoria no está disponible (fallback sin memoria).
    /// </summary>
    Task<TikyMemoriaDto?> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default);

    /// <summary>
    /// mem_update: actualizar por `id` exacto. `id` no vacío; `title` no vacío. `content/type/topic_key/scope/session`
    /// se actualizan; `created_at` se conserva; `updated_at` cambia. Devuelve null si no existe o memoria no disponible.
    /// </summary>
    Task<TikyMemoriaDto?> mem_update(TikyMemoriaDto memoria, CancellationToken ct = default);

    /// <summary>
    /// mem_search: recall. FTS5 con fallback LIKE + filtros (scope/type/topic_key/session) + limit/top_k.
    /// No reordena nada ajeno. Devuelve lista vacía si la memoria no está disponible (fallback sin memoria).
    /// </summary>
    Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = 10,
        CancellationToken ct = default);
}

/// <summary>
/// Puerto de persistencia cruda de memoria Tiky. Implementado en Infraestructura con Microsoft.Data.Sqlite + SQL crudo.
/// Las implementaciones pueden lanzar; <see cref="ITikyMemoriaServicio"/> aplica el fallback sin memoria.
/// </summary>
public interface ITikyMemoriaStore
{
    Task<TikyMemoriaDto> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default);

    Task<TikyMemoriaDto?> mem_update(TikyMemoriaDto memoria, CancellationToken ct = default);

    Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = 10,
        CancellationToken ct = default);
}
