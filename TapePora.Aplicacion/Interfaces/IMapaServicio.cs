using TapePora.Aplicacion.Servicios.Mapa.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IMapaServicio
{
    Task<IReadOnlyList<PuntoMapaPublicoDto>> ObtenerPuntosPublicosAsync(CancellationToken ct = default);
}
