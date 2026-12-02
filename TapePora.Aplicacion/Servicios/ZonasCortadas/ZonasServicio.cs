using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;
using TapePora.Dominio.Modulos.ZonasCortadas.Enums;

namespace TapePora.Aplicacion.Servicios.ZonasCortadas;

public class ZonasServicio : IZonasServicio
{
    private readonly IRepositorioZonasCortadas _zonas;
    private readonly IRepositorioReportes _reportes;
    private readonly IRepositorioTareas _tareas;
    private readonly IRepositorioUsuarios _usuarios;

    public ZonasServicio(
        IRepositorioZonasCortadas zonas,
        IRepositorioReportes reportes,
        IRepositorioTareas tareas,
        IRepositorioUsuarios usuarios)
    {
        _zonas = zonas;
        _reportes = reportes;
        _tareas = tareas;
        _usuarios = usuarios;
    }

    public async Task<IReadOnlyList<ZonaCortadaDto>> ObtenerTodasAsync(CancellationToken ct = default)
    {
        var zonas = await _zonas.ObtenerTodosAsync(ct);
        var nombres = await ObtenerNombresUsuariosAsync(ct);

        return zonas.Select(zona => ADto(zona, nombres)).ToList();
    }

    public async Task<IReadOnlyList<ZonaCortadaPublicaDto>> ObtenerVigentesAsync(CancellationToken ct = default)
    {
        var zonas = await _zonas.ObtenerVigentesAsync(ct);
        return zonas.Select(APublicoDto).ToList();
    }

    public async Task<ZonaCortadaDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        var zona = await _zonas.ObtenerPorIdAsync(id, ct);
        if (zona is null)
            return null;

        var nombres = await ObtenerNombresUsuariosAsync(ct);
        return ADto(zona, nombres);
    }

    public async Task<ZonaCortadaDto> CrearAsync(CrearZonaCortadaDto dto, Guid idUsuarios, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Descripcion))
            throw new ArgumentException("La descripción de la zona es obligatoria.");

        if (dto.Lat < -90 || dto.Lat > 90 || dto.Lng < -180 || dto.Lng > 180)
            throw new ArgumentException("Las coordenadas de la zona no son válidas.");

        if (dto.TareaId.HasValue && !dto.ReporteId.HasValue)
            throw new ArgumentException("Para vincular una tarea hay que indicar el reporte de origen.");

        Reporte? reporte = null;
        if (dto.ReporteId.HasValue)
        {
            reporte = await _reportes.ObtenerPorIdAsync(dto.ReporteId.Value, ct)
                ?? throw new KeyNotFoundException("No existe el reporte indicado.");

            if (reporte.ZonaCortadaId.HasValue)
                throw new InvalidOperationException("El reporte ya está vinculado a una zona cortada.");
        }

        Tarea? tarea = null;
        if (dto.TareaId.HasValue)
        {
            tarea = await _tareas.ObtenerPorIdAsync(dto.TareaId.Value, ct)
                ?? throw new KeyNotFoundException("No existe la tarea indicada.");

            if (tarea.ReporteId != dto.ReporteId.Value)
                throw new ArgumentException("La tarea no pertenece al reporte indicado.");

            if (tarea.ZonaCortadaId.HasValue)
                throw new InvalidOperationException("La tarea ya está vinculada a una zona cortada.");
        }

        var zona = new ZonaCortada
        {
            Descripcion = dto.Descripcion.Trim(),
            Direccion = string.IsNullOrWhiteSpace(dto.Direccion) ? null : dto.Direccion.Trim(),
            Lat = dto.Lat,
            Lng = dto.Lng,
            Estado = EstadoZonaCortada.Vigente,
            IdUsuarios = idUsuarios,
        };

        await _zonas.AgregarAsync(zona, ct);

        // El vínculo se escribe después de guardar la zona: su Id ya existe desde el constructor.
        if (reporte is not null)
        {
            reporte.ZonaCortadaId = zona.Id;
            await _reportes.ActualizarAsync(reporte, ct);
        }

        if (tarea is not null)
        {
            tarea.ZonaCortadaId = zona.Id;
            await _tareas.ActualizarAsync(tarea, ct);
        }

        var nombres = await ObtenerNombresUsuariosAsync(ct);
        return ADto(zona, nombres);
    }

    public async Task<ZonaCortadaDto?> LevantarAsync(Guid id, Guid idUsuarios, CancellationToken ct = default)
    {
        var zona = await _zonas.ObtenerPorIdAsync(id, ct);
        if (zona is null)
            return null;

        if (zona.Estado == EstadoZonaCortada.Levantado)
            throw new InvalidOperationException("La zona ya está levantada.");

        zona.Estado = EstadoZonaCortada.Levantado;
        zona.IdUsuariosLevantadoPor = idUsuarios;
        zona.LevantadoEn = DateTime.UtcNow;

        await _zonas.ActualizarAsync(zona, ct);

        var nombres = await ObtenerNombresUsuariosAsync(ct);
        return ADto(zona, nombres);
    }

    public async Task<ZonaCortadaDto?> VincularAsync(Guid id, VincularZonaCortadaDto dto, CancellationToken ct = default)
    {
        var zona = await _zonas.ObtenerPorIdAsync(id, ct);
        if (zona is null)
            return null;

        if (!dto.ReporteId.HasValue && !dto.TareaId.HasValue)
            throw new ArgumentException("Indicá un reporte o una tarea para vincular.");

        // valido todo antes de escribir, para no dejar un vínculo a medias
        Reporte? reporte = null;
        if (dto.ReporteId.HasValue)
        {
            reporte = await _reportes.ObtenerPorIdAsync(dto.ReporteId.Value, ct)
                ?? throw new KeyNotFoundException("No existe el reporte indicado.");

            if (reporte.ZonaCortadaId.HasValue && reporte.ZonaCortadaId.Value != zona.Id)
                throw new InvalidOperationException("El reporte ya está vinculado a otra zona cortada.");
        }

        Tarea? tarea = null;
        if (dto.TareaId.HasValue)
        {
            tarea = await _tareas.ObtenerPorIdAsync(dto.TareaId.Value, ct)
                ?? throw new KeyNotFoundException("No existe la tarea indicada.");

            if (tarea.ZonaCortadaId.HasValue && tarea.ZonaCortadaId.Value != zona.Id)
                throw new InvalidOperationException("La tarea ya está vinculada a otra zona cortada.");

            if (reporte is not null && tarea.ReporteId != reporte.Id)
                throw new ArgumentException("La tarea no pertenece al reporte indicado.");

            var reporteDeTarea = await _reportes.ObtenerPorIdAsync(tarea.ReporteId, ct);
            if (reporteDeTarea?.ZonaCortadaId is Guid zonaDelReporte && zonaDelReporte != zona.Id)
                throw new InvalidOperationException("El reporte de la tarea está vinculado a otra zona cortada.");
        }

        if (reporte is not null && reporte.ZonaCortadaId != zona.Id)
        {
            reporte.ZonaCortadaId = zona.Id;
            await _reportes.ActualizarAsync(reporte, ct);
        }

        if (tarea is not null && tarea.ZonaCortadaId != zona.Id)
        {
            tarea.ZonaCortadaId = zona.Id;
            await _tareas.ActualizarAsync(tarea, ct);
        }

        var nombres = await ObtenerNombresUsuariosAsync(ct);
        return ADto(zona, nombres);
    }

    private async Task<IReadOnlyDictionary<Guid, string>> ObtenerNombresUsuariosAsync(CancellationToken ct)
    {
        var usuarios = await _usuarios.ObtenerTodosAsync(ct);
        return usuarios.ToDictionary(usuario => usuario.Id, usuario => usuario.NombreUsuario);
    }

    private static ZonaCortadaDto ADto(ZonaCortada zona, IReadOnlyDictionary<Guid, string> nombres)
    {
        return new ZonaCortadaDto
        {
            Id = zona.Id,
            Descripcion = zona.Descripcion,
            Direccion = zona.Direccion,
            Lat = zona.Lat,
            Lng = zona.Lng,
            Estado = zona.Estado.ToString(),
            IdUsuarios = zona.IdUsuarios,
            CreadorNombreUsuario = NombreUsuario(nombres, zona.IdUsuarios),
            IdUsuariosLevantadoPor = zona.IdUsuariosLevantadoPor,
            LevantadoPorNombreUsuario = zona.IdUsuariosLevantadoPor.HasValue
                ? NombreUsuario(nombres, zona.IdUsuariosLevantadoPor.Value)
                : null,
            LevantadoEn = zona.LevantadoEn,
            CreatedAt = zona.CreatedAt,
        };
    }

    private static ZonaCortadaPublicaDto APublicoDto(ZonaCortada zona)
    {
        return new ZonaCortadaPublicaDto
        {
            Id = zona.Id,
            Descripcion = zona.Descripcion,
            Direccion = zona.Direccion,
            Lat = zona.Lat,
            Lng = zona.Lng,
            CreatedAt = zona.CreatedAt,
        };
    }

    private static string? NombreUsuario(IReadOnlyDictionary<Guid, string> nombres, Guid id)
        => nombres.TryGetValue(id, out var nombre) ? nombre : null;
}
