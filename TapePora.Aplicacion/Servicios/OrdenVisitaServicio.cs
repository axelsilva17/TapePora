using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Aplicacion.Servicios;

public sealed class OrdenVisitaServicio : IOrdenVisitaServicio
{
    private readonly IOrdenVisitaStore _store;

    public OrdenVisitaServicio(IOrdenVisitaStore store)
    {
        _store = store;
    }

    public async Task<OrdenVisitaDto> GuardarOrdenAsync(OrdenVisitaDto orden, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(orden);

        if (orden.CuadrillaId == Guid.Empty)
            throw new ArgumentException("CuadrillaId es obligatorio.", nameof(orden));

        if (string.IsNullOrWhiteSpace(orden.Turno))
            throw new ArgumentException("Turno es obligatorio.", nameof(orden));

        var paradas = orden.Paradas ?? Array.Empty<ParadaVisitaDto>();
        var normalizada = new OrdenVisitaDto
        {
            CuadrillaId = orden.CuadrillaId,
            Turno = orden.Turno,
            Paradas = paradas.Select(ValidarParada).OrderBy(p => p.Orden).ToList(),
        };

        return await _store.GuardarOrdenAsync(normalizada, ct);
    }

    public async Task<OrdenVisitaDto?> ObtenerOrdenAsync(Guid cuadrillaId, string turno, CancellationToken ct = default)
    {
        if (cuadrillaId == Guid.Empty)
            throw new ArgumentException("CuadrillaId es obligatorio.", nameof(cuadrillaId));

        if (string.IsNullOrWhiteSpace(turno))
            throw new ArgumentException("Turno es obligatorio.", nameof(turno));

        return await _store.ObtenerOrdenAsync(cuadrillaId, turno, ct);
    }

    public async Task<ParadaVisitaDto?> MarcarParadaVisitadaAsync(MarcarParadaVisitadaDto dto, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(dto);

        if (dto.CuadrillaId == Guid.Empty)
            throw new ArgumentException("CuadrillaId es obligatorio.", nameof(dto));

        if (string.IsNullOrWhiteSpace(dto.Turno))
            throw new ArgumentException("Turno es obligatorio.", nameof(dto));

        if (dto.ReporteId == Guid.Empty)
            throw new ArgumentException("ReporteId es obligatorio.", nameof(dto));

        if (dto.TareaId == Guid.Empty)
            throw new ArgumentException("TareaId es obligatorio.", nameof(dto));

        return await _store.MarcarParadaVisitadaAsync(dto, ct);
    }

    private static ParadaVisitaDto ValidarParada(ParadaVisitaDto parada)
    {
        ArgumentNullException.ThrowIfNull(parada);

        if (parada.ReporteId == Guid.Empty)
            throw new ArgumentException("ReporteId es obligatorio en cada parada.");

        if (parada.TareaId == Guid.Empty)
            throw new ArgumentException("TareaId es obligatorio en cada parada.");

        if (parada.Orden < 0)
            throw new ArgumentException("Orden no puede ser negativo.");

        return new ParadaVisitaDto
        {
            ReporteId = parada.ReporteId,
            TareaId = parada.TareaId,
            Orden = parada.Orden,
            NombreCalle = parada.NombreCalle,
            Visitado = parada.Visitado,
        };
    }
}
