using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Read side of the live panels: every query is projected in the database and returns the panel
/// DTOs directly (no entities, no IQueryable leaves this boundary). Read-only by design, so the
/// panels never touch the write repositories.
/// </summary>
public interface IConsultasPanel
{
    /// <summary>
    /// All reports, newest first, already numbered by arrival order (same number the COE list
    /// shows today) with the highest-ranked task state of each report flattened in.
    /// </summary>
    Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesAsync(CancellationToken ct = default);

    /// <summary>All tasks, newest first, with the report number/state and the cuadrilla name resolved.</summary>
    Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasAsync(CancellationToken ct = default);

    /// <summary>The cuadrilla the authenticated user belongs to, or null when there is none.</summary>
    Task<Guid?> ObtenerCuadrillaDeUsuarioAsync(Guid idUsuarios, CancellationToken ct = default);

    /// <summary>Tasks of one cuadrilla, newest first, with the report number/state resolved.</summary>
    Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default);

    /// <summary>The reports referenced by the tasks of one cuadrilla, newest first and numbered.</summary>
    Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default);

    /// <summary>Counters of the COE admin panel, one aggregate query per counter group.</summary>
    Task<ContadoresPanelDto> ObtenerContadoresAsync(CancellationToken ct = default);
}
