using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Builds the single payload the live panels poll, with a variant per role.
/// </summary>
public interface ISincronizacionServicio
{
    /// <summary>COE / Administrador: reports, tasks and the admin panel counters.</summary>
    Task<PanelSincronizacionDto> ObtenerPanelCoeAsync(CancellationToken ct = default);

    /// <summary>
    /// Cuadrilla: only the tasks of the user's cuadrilla plus the reports those tasks reference.
    /// No global counters. A user without a cuadrilla gets an empty panel, never an error.
    /// </summary>
    Task<PanelSincronizacionDto> ObtenerPanelCuadrillaAsync(Guid idUsuarios, CancellationToken ct = default);
}
