using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IOrdenVisitaServicio
{
    Task<OrdenVisitaDto> GuardarOrdenAsync(OrdenVisitaDto orden, CancellationToken ct = default);

    Task<OrdenVisitaDto?> ObtenerOrdenAsync(Guid cuadrillaId, string turno, CancellationToken ct = default);

    Task<ParadaVisitaDto?> MarcarParadaVisitadaAsync(MarcarParadaVisitadaDto dto, CancellationToken ct = default);
}

/// <summary>Persistencia cruda de OrdenVisita, fuera del contexto EF principal.</summary>
public interface IOrdenVisitaStore
{
    Task<OrdenVisitaDto> GuardarOrdenAsync(OrdenVisitaDto orden, CancellationToken ct = default);

    Task<OrdenVisitaDto?> ObtenerOrdenAsync(Guid cuadrillaId, string turno, CancellationToken ct = default);

    Task<ParadaVisitaDto?> MarcarParadaVisitadaAsync(MarcarParadaVisitadaDto dto, CancellationToken ct = default);
}
