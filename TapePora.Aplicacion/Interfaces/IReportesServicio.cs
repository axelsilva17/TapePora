using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IReportesServicio
{
    Task<ReporteDto> CrearAsync(CrearReporteDto dto, Guid? idUsuarios, CancellationToken ct = default);
    Task<ReporteDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<ReporteDto>> ObtenerTodosAsync(CancellationToken ct = default);
    Task<IReadOnlyList<ReporteDto>> ObtenerMiosAsync(Guid usuarioId, CancellationToken ct = default);
    Task<ReporteDto> ActualizarClasificacionAsync(Guid id, ActualizarClasificacionReporteDto dto, CancellationToken ct = default);
}
