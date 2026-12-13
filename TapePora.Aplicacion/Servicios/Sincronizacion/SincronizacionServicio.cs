using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Servicios.Sincronizacion;

/// <summary>
/// Composes the live-panel payload out of the read-side queries. The order of the awaits is
/// deliberate: every query shares the same DbContext, which does not allow concurrent commands.
/// </summary>
public class SincronizacionServicio : ISincronizacionServicio
{
    private readonly IConsultasPanel _consultas;

    public SincronizacionServicio(IConsultasPanel consultas)
    {
        _consultas = consultas;
    }

    public async Task<PanelSincronizacionDto> ObtenerPanelCoeAsync(CancellationToken ct = default)
    {
        var reportes = await _consultas.ObtenerReportesAsync(ct);
        var tareas = await _consultas.ObtenerTareasAsync(ct);
        var contadores = await _consultas.ObtenerContadoresAsync(ct);

        // the report number is global by arrival order, so the tasks take it from the same map
        // TareasServicio.ObtenerNumerosReporteAsync builds today (no extra round trip: the reports
        // are already loaded for this same payload)
        NumerarTareas(tareas, reportes);

        return new PanelSincronizacionDto
        {
            GeneradoEn = DateTime.UtcNow,
            Reportes = reportes,
            Tareas = tareas,
            Contadores = contadores,
        };
    }

    public async Task<PanelSincronizacionDto> ObtenerPanelCuadrillaAsync(Guid idUsuarios, CancellationToken ct = default)
    {
        var cuadrillaId = await _consultas.ObtenerCuadrillaDeUsuarioAsync(idUsuarios, ct);

        // same rule as GET /api/tareas/mias: without a cuadrilla there is nothing to show
        if (cuadrillaId is null)
        {
            return new PanelSincronizacionDto
            {
                GeneradoEn = DateTime.UtcNow,
                Reportes = Array.Empty<ReportePanelDto>(),
                Tareas = Array.Empty<TareaPanelDto>(),
                Contadores = null,
            };
        }

        var tareas = await _consultas.ObtenerTareasDeCuadrillaAsync(cuadrillaId.Value, ct);
        var reportes = await _consultas.ObtenerReportesDeCuadrillaAsync(cuadrillaId.Value, ct);

        NumerarTareas(tareas, reportes);

        return new PanelSincronizacionDto
        {
            GeneradoEn = DateTime.UtcNow,
            Reportes = reportes,
            Tareas = tareas,
            Contadores = null,
        };
    }

    /// <summary>Fills ReporteNumero from the report number map of the same payload.</summary>
    private static void NumerarTareas(IReadOnlyList<TareaPanelDto> tareas, IReadOnlyList<ReportePanelDto> reportes)
    {
        if (tareas.Count == 0)
            return;

        var numeroPorReporte = reportes.ToDictionary(reporte => reporte.Id, reporte => reporte.Numero);

        foreach (var tarea in tareas)
            tarea.ReporteNumero = numeroPorReporte.TryGetValue(tarea.ReporteId, out var numero) ? numero : null;
    }
}
