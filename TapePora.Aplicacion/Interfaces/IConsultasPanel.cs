using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IConsultasPanel
{
    Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesAsync(CancellationToken ct = default);

    Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasAsync(CancellationToken ct = default);

    Task<Guid?> ObtenerCuadrillaDeUsuarioAsync(Guid idUsuarios, CancellationToken ct = default);

    Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default);

    Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default);

    Task<ContadoresPanelDto> ObtenerContadoresAsync(CancellationToken ct = default);
}
