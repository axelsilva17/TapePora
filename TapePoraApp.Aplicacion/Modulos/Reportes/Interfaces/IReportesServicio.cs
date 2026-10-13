using TapePoraApp.Aplicacion.Modulos.Reportes.DTOs;

namespace TapePoraApp.Aplicacion.Modulos.Reportes.Interfaces;

public interface IReportesServicio
{
    Task<ReporteDto> CrearAsync(CrearReporteDto dto, CancellationToken ct = default);
    IReadOnlyList<ReporteDto> ObtenerTodos();
}