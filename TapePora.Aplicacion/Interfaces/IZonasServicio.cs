using TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IZonasServicio
{
    Task<IReadOnlyList<ZonaCortadaDto>> ObtenerTodasAsync(CancellationToken ct = default);

    Task<IReadOnlyList<ZonaCortadaPublicaDto>> ObtenerVigentesAsync(CancellationToken ct = default);

    Task<ZonaCortadaDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default);

    Task<ZonaCortadaDto> CrearAsync(CrearZonaCortadaDto dto, Guid idUsuarios, CancellationToken ct = default);

    Task<ZonaCortadaDto?> LevantarAsync(Guid id, Guid idUsuarios, CancellationToken ct = default);

    Task<ZonaCortadaDto?> VincularAsync(Guid id, VincularZonaCortadaDto dto, CancellationToken ct = default);
}
