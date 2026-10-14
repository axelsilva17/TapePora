using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IReportesServicio
{
    Task<ReporteDto> CrearAsync(CrearReporteDto dto, CancellationToken ct = default);
    Task<IReadOnlyList<ReporteDto>> ObtenerTodosAsync(CancellationToken ct = default);
}