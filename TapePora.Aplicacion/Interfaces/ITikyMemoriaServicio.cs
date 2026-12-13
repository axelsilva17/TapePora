using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface ITikyMemoriaServicio
{
    Task<TikyMemoriaDto?> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default);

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
