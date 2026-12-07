
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Comun;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.Reportes.Enums;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;

namespace TapePora.Aplicacion.Servicios.Reportes;

public class ReportesServicio : IReportesServicio
{
    private readonly IRepositorioReportes _repositorio;
    private readonly IRepositorioTareas _tareas;

    public ReportesServicio(IRepositorioReportes repositorio, IRepositorioTareas tareas)
    {
        _repositorio = repositorio;
        _tareas = tareas;
    }

    public async Task<ReporteDto> CrearAsync(CrearReporteDto dto, Guid? idUsuarios, CancellationToken ct = default)
    {
        // Creamos la entidad con las coordenadas, el autor y estado inicial Pendiente
        var nuevoReporte = new Reporte
        {
            Descripcion = dto.Descripcion,
            FotoUrl = dto.FotoUrl,
            Lat = dto.Lat,
            Lng = dto.Lng,
            Direccion = dto.Direccion,
            IdUsuarios = idUsuarios,
            Estado = EstadoReporte.Pendiente
        };

        await _repositorio.AgregarAsync(nuevoReporte, ct);

        var numero = await ObtenerNumeroAsync(nuevoReporte.Id, ct);
        return ADto(nuevoReporte, numero, null);
    }

    public async Task<ReporteDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);
        var indice = reportes.ToList().FindIndex(r => r.Id == id);
        if (indice < 0) return null;

        var reporte = reportes[indice];
        var tareas = await _tareas.ObtenerPorReporteAsync(id, ct);
        return ADto(reporte, indice + 1, ObtenerTareaResumen(tareas));
    }

    public async Task<IReadOnlyList<ReporteDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);
        var tareas = await _tareas.ObtenerTodosAsync(ct);
        var tareasPorReporte = tareas
            .GroupBy(t => t.ReporteId)
            .ToDictionary(g => g.Key, g => ObtenerTareaResumen(g));

        // El repositorio entrega orden de llegada (ascendente): el número sale de ese índice.
        // Para mostrar, invertimos: el reporte más nuevo aparece primero.
        return reportes
            .Select((reporte, indice) => ADto(reporte, indice + 1, tareasPorReporte.GetValueOrDefault(reporte.Id)))
            .Reverse()
            .ToList();
    }

    public async Task<IReadOnlyList<ReporteDto>> ObtenerMiosAsync(Guid usuarioId, CancellationToken ct = default)
    {
        // El número es global por orden de llegada, no por usuario: se calcula sobre la lista completa.
        var reportes = await _repositorio.ObtenerTodosAsync(ct);
        var tareas = await _tareas.ObtenerTodosAsync(ct);
        var tareasPorReporte = tareas
            .GroupBy(t => t.ReporteId)
            .ToDictionary(g => g.Key, g => ObtenerTareaResumen(g));

        // Mismo criterio que el listado COE: numeración por llegada, presentación del más nuevo al más viejo.
        return reportes
            .Select((reporte, indice) => new { reporte, numero = indice + 1 })
            .Where(x => x.reporte.IdUsuarios == usuarioId)
            .Select(x => ADto(x.reporte, x.numero, tareasPorReporte.GetValueOrDefault(x.reporte.Id)))
            .Reverse()
            .ToList();
    }

    public async Task<ReporteDto> ActualizarClasificacionAsync(Guid id, ActualizarClasificacionReporteDto dto, CancellationToken ct = default)
    {
        var reporte = await _repositorio.ObtenerPorIdAsync(id, ct)
            ?? throw new KeyNotFoundException("Reporte no encontrado.");

        if (!Enum.TryParse<NivelClasificacion>(dto.Nivel, true, out var nivel) || nivel == NivelClasificacion.SinClasificar)
            throw new ArgumentException("Nivel de clasificación inválido.");

        reporte.Nivel = nivel;
        reporte.ClasificadoEn = DateTime.UtcNow;
        if (reporte.Estado == EstadoReporte.Pendiente)
            reporte.Estado = EstadoReporte.Clasificado;

        await _repositorio.ActualizarAsync(reporte, ct);

        var numero = await ObtenerNumeroAsync(id, ct);
        var tareas = await _tareas.ObtenerPorReporteAsync(id, ct);
        return ADto(reporte, numero, ObtenerTareaResumen(tareas));
    }

    public async Task<ReporteDto?> ActualizarAsync(Guid id, ActualizarReporteDto dto, CancellationToken ct = default)
    {
        var reporte = await _repositorio.ObtenerPorIdAsync(id, ct);
        if (reporte is null)
            return null;

        // solo se editan los datos propios del reporte: estado y clasificación tienen su propio flujo
        reporte.Descripcion = dto.Descripcion;
        reporte.FotoUrl = dto.FotoUrl;
        reporte.Lat = dto.Lat;
        reporte.Lng = dto.Lng;
        reporte.Direccion = dto.Direccion;

        await _repositorio.ActualizarAsync(reporte, ct);

        var numero = await ObtenerNumeroAsync(id, ct);
        var tareas = await _tareas.ObtenerPorReporteAsync(id, ct);
        return ADto(reporte, numero, ObtenerTareaResumen(tareas));
    }

    public async Task<ResultadoEliminacion> EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var reporte = await _repositorio.ObtenerPorIdAsync(id, ct);
        if (reporte is null)
            return ResultadoEliminacion.NoEncontrado;

        // las tareas apuntan al reporte: si hay al menos una, la FK impide borrarlo
        var tareas = await _tareas.ObtenerPorReporteAsync(id, ct);
        if (tareas.Count > 0)
            return ResultadoEliminacion.TieneDependencias;

        await _repositorio.EliminarAsync(id, ct);
        return ResultadoEliminacion.Eliminado;
    }

    private async Task<int> ObtenerNumeroAsync(Guid id, CancellationToken ct)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);
        var indice = reportes.ToList().FindIndex(r => r.Id == id);
        return indice < 0 ? 0 : indice + 1;
    }

    private static (Guid? Id, string? Estado)? ObtenerTareaResumen(IEnumerable<TapePora.Dominio.Modulos.TareasCuadrillas.Entities.Tarea> tareas)
    {
        var tarea = tareas
            .OrderByDescending(t => t.Estado == EstadoTarea.Resuelto ? 2 : t.Estado == EstadoTarea.EnCamino ? 1 : 0)
            .ThenByDescending(t => t.CreatedAt)
            .FirstOrDefault();

        return tarea == null ? null : (tarea.Id, tarea.Estado.ToString());
    }

    private static ReporteDto ADto(Reporte reporte, int numero, (Guid? Id, string? Estado)? tarea)
    {
        return new ReporteDto
        {
            Id = reporte.Id,
            Numero = numero,
            Descripcion = reporte.Descripcion,
            FotoUrl = reporte.FotoUrl,
            Estado = reporte.Estado.ToString(),
            Lat = reporte.Lat,
            Lng = reporte.Lng,
            Nivel = reporte.Nivel.ToString(),
            Direccion = reporte.Direccion,
            CreatedAt = reporte.CreatedAt,
            TareaId = tarea?.Id,
            TareaEstado = tarea?.Estado,
            ZonaCortadaId = reporte.ZonaCortadaId,
        };
    }
}
