using TapePora.Aplicacion.Servicios.Mapa.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IMapaServicio
{
    /// <summary>Puntos de estado de calle para el mapa sin sesión.</summary>
    Task<IReadOnlyList<PuntoMapaPublicoDto>> ObtenerPuntosPublicosAsync(CancellationToken ct = default);
}
