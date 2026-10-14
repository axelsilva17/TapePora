using TapePoraApp.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePoraApp.Aplicacion.Interfaces;

public interface IReportesServicio
{
    Task<ReporteDto> CrearAsync(CrearReporteDto dto, CancellationToken ct = default);
    IReadOnlyList<ReporteDto> ObtenerTodos();
}