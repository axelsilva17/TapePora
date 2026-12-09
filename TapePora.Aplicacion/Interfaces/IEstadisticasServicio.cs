using TapePora.Aplicacion.Servicios.Estadisticas.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IEstadisticasServicio
{
    Task<ResumenEstadisticasDto> ObtenerResumenAsync(CancellationToken ct = default);
}
