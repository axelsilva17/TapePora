using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;

namespace TapePora.Aplicacion.Servicios.TareasCuadrillas;

public class TareasServicio : ITareasServicio
{
    private readonly IRepositorioTareas _tareas;
    private readonly IRepositorioReportes _reportes;
    private readonly IRepositorioCuadrillas _cuadrillas;
    private readonly IRepositorioTareasEstadoHistorial _historial;
    private readonly IRepositorioUsuarios _usuarios;

    public TareasServicio(
        IRepositorioTareas tareas,
        IRepositorioReportes reportes,
        IRepositorioCuadrillas cuadrillas,
        IRepositorioTareasEstadoHistorial historial,
        IRepositorioUsuarios usuarios)
    {
        _tareas = tareas;
        _reportes = reportes;
        _cuadrillas = cuadrillas;
        _historial = historial;
        _usuarios = usuarios;
    }

    public async Task<TareaDto> CrearAsync(CrearTareaDto dto, Guid? idUsuarios, CancellationToken ct = default)
    {
        // toda tarea nace de un reporte existente: el script exige id_reportes NOT NULL
        var reporte = await _reportes.ObtenerPorIdAsync(dto.ReporteId, ct)
            ?? throw new KeyNotFoundException("No existe el reporte indicado.");

        Cuadrilla? cuadrilla = null;
        if (dto.CuadrillaId.HasValue)
        {
            cuadrilla = await ValidarCuadrillaAsync(dto.CuadrillaId.Value, ct);
        }

        // si el COE no escribió descripción, se toma la del reporte de origen
        var descripcion = string.IsNullOrWhiteSpace(dto.Descripcion)
            ? reporte.Descripcion
            : dto.Descripcion;

        var tarea = new Tarea
        {
            ReporteId = dto.ReporteId,
            Descripcion = descripcion,
            Instrucciones = dto.Instrucciones,
            CuadrillaId = dto.CuadrillaId,
            Estado = EstadoTarea.Libre,
        };

        // si ya nace asignada, queda registrado quién la asignó y cuándo
        if (dto.CuadrillaId.HasValue)
        {
            tarea.IdUsuarios = idUsuarios;
            tarea.AsignadaEn = DateTime.UtcNow;
        }

        await _tareas.AgregarAsync(tarea, ct);

        return ADto(tarea, cuadrilla?.Nombre, Array.Empty<HistorialTareaDto>());
    }

    public async Task<IReadOnlyList<TareaDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var tareas = await _tareas.ObtenerTodosAsync(ct);
        var nombres = await ObtenerNombresCuadrillasAsync(ct);

        // los listados no incluyen historial: se consulta por separado con GET /api/tareas/{id}/historial
        return tareas
            .OrderByDescending(tarea => tarea.CreatedAt)
            .Select(tarea => ADto(tarea, NombreCuadrilla(tarea.CuadrillaId, nombres), Array.Empty<HistorialTareaDto>()))
            .ToList();
    }

    public async Task<TareaDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        var tarea = await _tareas.ObtenerPorIdAsync(id, ct);

        return tarea is null ? null : await ADtoConHistorialAsync(tarea, ct);
    }

    public async Task<TareaDto?> ObtenerPorIdParaCuadrillaAsync(Guid id, Guid idUsuarios, CancellationToken ct = default)
    {
        var usuario = await _usuarios.ObtenerPorIdAsync(idUsuarios, ct);

        // sin cuadrilla asignada el usuario no puede ver tareas de ninguna cuadrilla
        if (usuario?.CuadrillaId is null)
            return null;

        var tarea = await _tareas.ObtenerPorIdAsync(id, ct);

        // id existente pero de otra cuadrilla también se trata como no encontrado
        if (tarea is null || tarea.CuadrillaId != usuario.CuadrillaId)
            return null;

        return await ADtoConHistorialAsync(tarea, ct);
    }

    public async Task<TareaDto?> AsignarAsync(Guid id, AsignarTareaDto dto, Guid idUsuarios, CancellationToken ct = default)
    {
        var tarea = await _tareas.ObtenerPorIdAsync(id, ct);
        if (tarea is null)
            return null;

        var cuadrilla = await ValidarCuadrillaAsync(dto.CuadrillaId, ct);

        // asignar no cambia el estado: por eso NO se escribe historial
        tarea.CuadrillaId = dto.CuadrillaId;
        tarea.IdUsuarios = idUsuarios;
        tarea.AsignadaEn = DateTime.UtcNow;

        await _tareas.ActualizarAsync(tarea, ct);

        return ADto(tarea, cuadrilla.Nombre, Array.Empty<HistorialTareaDto>());
    }

    public async Task<TareaDto?> CambiarEstadoAsync(Guid id, CambiarEstadoTareaDto dto, Guid idUsuarios, CancellationToken ct = default)
    {
        var tarea = await _tareas.ObtenerPorIdAsync(id, ct);
        if (tarea is null)
            return null;

        // alcance por cuadrilla: sin ella, o si la tarea es de otra, se rechaza antes de escribir historial
        var usuario = await _usuarios.ObtenerPorIdAsync(idUsuarios, ct);
        if (usuario?.CuadrillaId is null || tarea.CuadrillaId != usuario.CuadrillaId)
            throw new UnauthorizedAccessException("La tarea no pertenece a la cuadrilla del usuario.");

        if (!Enum.TryParse<EstadoTarea>(dto.Estado, ignoreCase: true, out var estadoNuevo) ||
            !Enum.IsDefined(estadoNuevo))
        {
            throw new ArgumentException("El estado indicado no es válido.");
        }

        var estadoAnterior = tarea.Estado;

        // el ranking del enum es el orden del flujo: Libre=0, EnCamino=1, Resuelto=2
        if ((int)estadoNuevo <= (int)estadoAnterior)
            throw new InvalidOperationException("Solo se permiten avances de estado: Libre, EnCamino, Resuelto.");

        var registro = new TareaEstadoHistorial
        {
            TareaId = tarea.Id,
            EstadoAnterior = estadoAnterior.ToString(),
            EstadoNuevo = estadoNuevo.ToString(),
            IdUsuarios = idUsuarios,
            CambiadoEn = DateTime.UtcNow,
            Observacion = dto.Observacion,
        };

        // el historial es append-only: una fila por cambio, sin actualizaciones ni borrados
        await _historial.AgregarAsync(registro, ct);

        tarea.Estado = estadoNuevo;
        await _tareas.ActualizarAsync(tarea, ct);

        return await ADtoConHistorialAsync(tarea, ct);
    }

    public async Task<IReadOnlyList<TareaDto>> ObtenerMiasAsync(Guid idUsuarios, CancellationToken ct = default)
    {
        var usuario = await _usuarios.ObtenerPorIdAsync(idUsuarios, ct);

        // sin usuario o sin cuadrilla asignada no hay tareas propias que mostrar
        if (usuario?.CuadrillaId is null)
            return Array.Empty<TareaDto>();

        var tareas = await _tareas.ObtenerPorCuadrillaAsync(usuario.CuadrillaId.Value, ct);
        var nombres = await ObtenerNombresCuadrillasAsync(ct);

        return tareas
            .Select(tarea => ADto(tarea, NombreCuadrilla(tarea.CuadrillaId, nombres), Array.Empty<HistorialTareaDto>()))
            .ToList();
    }

    public async Task<IReadOnlyList<HistorialTareaDto>?> ObtenerHistorialAsync(Guid id, CancellationToken ct = default)
    {
        var tarea = await _tareas.ObtenerPorIdAsync(id, ct);
        if (tarea is null)
            return null;

        var historial = await _historial.ObtenerPorTareaAsync(id, ct);
        return historial.Select(AHistorialDto).ToList();
    }

    private async Task<Cuadrilla> ValidarCuadrillaAsync(Guid id, CancellationToken ct)
    {
        var cuadrilla = await _cuadrillas.ObtenerPorIdAsync(id, ct)
            ?? throw new KeyNotFoundException("No existe la cuadrilla indicada.");

        if (!cuadrilla.Activa)
            throw new ArgumentException("La cuadrilla indicada no está activa.");

        return cuadrilla;
    }

    private async Task<IReadOnlyDictionary<Guid, string>> ObtenerNombresCuadrillasAsync(CancellationToken ct)
    {
        var cuadrillas = await _cuadrillas.ObtenerTodosAsync(ct);
        return cuadrillas.ToDictionary(cuadrilla => cuadrilla.Id, cuadrilla => cuadrilla.Nombre);
    }

    private async Task<TareaDto> ADtoConHistorialAsync(Tarea tarea, CancellationToken ct)
    {
        string? nombreCuadrilla = null;
        if (tarea.CuadrillaId.HasValue)
        {
            var cuadrilla = await _cuadrillas.ObtenerPorIdAsync(tarea.CuadrillaId.Value, ct);
            nombreCuadrilla = cuadrilla?.Nombre;
        }

        var historial = await _historial.ObtenerPorTareaAsync(tarea.Id, ct);

        return ADto(tarea, nombreCuadrilla, historial.Select(AHistorialDto).ToList());
    }

    private static TareaDto ADto(Tarea tarea, string? nombreCuadrilla, IReadOnlyList<HistorialTareaDto> historial)
    {
        return new TareaDto
        {
            Id = tarea.Id,
            ReporteId = tarea.ReporteId,
            Descripcion = tarea.Descripcion,
            Instrucciones = tarea.Instrucciones,
            CuadrillaId = tarea.CuadrillaId,
            CuadrillaNombre = nombreCuadrilla,
            Estado = tarea.Estado.ToString(),
            IdUsuarios = tarea.IdUsuarios,
            AsignadaEn = tarea.AsignadaEn,
            CreatedAt = tarea.CreatedAt,
            Historial = historial,
        };
    }

    private static string? NombreCuadrilla(Guid? id, IReadOnlyDictionary<Guid, string> nombres)
        => id.HasValue && nombres.TryGetValue(id.Value, out var nombre) ? nombre : null;

    private static HistorialTareaDto AHistorialDto(TareaEstadoHistorial registro)
    {
        return new HistorialTareaDto
        {
            Id = registro.Id,
            EstadoAnterior = registro.EstadoAnterior,
            EstadoNuevo = registro.EstadoNuevo,
            IdUsuarios = registro.IdUsuarios,
            CambiadoEn = registro.CambiadoEn,
            Observacion = registro.Observacion,
        };
    }
}
