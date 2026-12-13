using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface ISincronizacionServicio
{
    Task<PanelSincronizacionDto> ObtenerPanelCoeAsync(CancellationToken ct = default);

    Task<PanelSincronizacionDto> ObtenerPanelCuadrillaAsync(Guid idUsuarios, CancellationToken ct = default);
}
