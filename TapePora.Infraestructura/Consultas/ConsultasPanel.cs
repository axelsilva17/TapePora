using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.Reportes.Enums;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;
using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Dominio.Modulos.ZonasCortadas.Enums;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Consultas;

/// <summary>
/// Read side of the live panels: everything is projected in the database (AsNoTracking + Select)
/// and the counters are plain COUNT / GROUP BY aggregates. No entity is ever materialized and no
/// navigation is Included.
/// </summary>
public class ConsultasPanel : IConsultasPanel
{
    // the COE reads its panel in Argentine time (UTC-3), same offset the stats endpoint uses
    private const int OffsetCoeHoras = -3;
    private const int DiasTendencia = 7;
    private const int TamanoRanking = 5;
    private const int TamanoUltimosReportes = 5;

    // the cuadrilla name is only shown for active cuadrillas; the rest fall back to this literal,
    // which is the same text the stats endpoint already returns today
    private const string CuadrillaSinNombre = "Cuadrilla sin nombre";
    private const string ZonaSinDescripcion = "Zona sin descripción";

    private readonly AppDbContext _context;

    public ConsultasPanel(AppDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Report row projected in SQL. Ordering rule of the task summary is copied from
    /// ReportesServicio.ObtenerTareaResumen: highest state rank (Resuelto &gt; EnCamino &gt; Libre)
    /// and, on ties, the most recently created task. A report without tasks yields nulls.
    /// </summary>
    private static readonly Expression<Func<Reporte, ReportePanelDto>> ProyeccionReporte = reporte => new ReportePanelDto
    {
        Id = reporte.Id,
        Descripcion = reporte.Descripcion,
        FotoUrl = reporte.FotoUrl,
        Estado = reporte.Estado == EstadoReporte.Pendiente ? "Pendiente"
            : reporte.Estado == EstadoReporte.Clasificado ? "Clasificado"
            : "Error",
        Lat = reporte.Lat,
        Lng = reporte.Lng,
        Nivel = reporte.Nivel == NivelClasificacion.SinClasificar ? "SinClasificar"
            : reporte.Nivel == NivelClasificacion.SePuedePasar ? "SePuedePasar"
            : reporte.Nivel == NivelClasificacion.Precaucion ? "Precaucion"
            : "NoSePuedePasar",
        Direccion = reporte.Direccion,
        CreatedAt = reporte.CreatedAt,
        ZonaCortadaId = reporte.ZonaCortadaId,
        TareaId = reporte.Tareas
            .OrderByDescending(tarea => tarea.Estado == EstadoTarea.Resuelto ? 2 : tarea.Estado == EstadoTarea.EnCamino ? 1 : 0)
            .ThenByDescending(tarea => tarea.CreatedAt)
            .ThenByDescending(tarea => tarea.Id)
            .Select(tarea => (Guid?)tarea.Id)
            .FirstOrDefault(),
        TareaEstado = reporte.Tareas
            .OrderByDescending(tarea => tarea.Estado == EstadoTarea.Resuelto ? 2 : tarea.Estado == EstadoTarea.EnCamino ? 1 : 0)
            .ThenByDescending(tarea => tarea.CreatedAt)
            .ThenByDescending(tarea => tarea.Id)
            .Select(tarea => tarea.Estado == EstadoTarea.Resuelto ? "Resuelto"
                : tarea.Estado == EstadoTarea.EnCamino ? "EnCamino"
                : "Libre")
            .FirstOrDefault(),
    };

    /// <summary>Task row projected in SQL, with the report state and the cuadrilla name resolved by joins.</summary>
    private static readonly Expression<Func<Tarea, TareaPanelDto>> ProyeccionTarea = tarea => new TareaPanelDto
    {
        Id = tarea.Id,
        ReporteId = tarea.ReporteId,
        ReporteEstado = tarea.Reporte!.Estado == EstadoReporte.Pendiente ? "Pendiente"
            : tarea.Reporte.Estado == EstadoReporte.Clasificado ? "Clasificado"
            : "Error",
        Descripcion = tarea.Descripcion,
        Instrucciones = tarea.Instrucciones,
        CuadrillaId = tarea.CuadrillaId,
        CuadrillaNombre = tarea.Cuadrilla == null ? null : tarea.Cuadrilla.Nombre,
        ZonaCortadaId = tarea.ZonaCortadaId,
        Estado = tarea.Estado == EstadoTarea.Resuelto ? "Resuelto"
            : tarea.Estado == EstadoTarea.EnCamino ? "EnCamino"
            : "Libre",
        IdUsuarios = tarea.IdUsuarios,
        AsignadaEn = tarea.AsignadaEn,
        CreatedAt = tarea.CreatedAt,
    };

    public async Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesAsync(CancellationToken ct = default)
    {
        // same arrival ordering as RepositorioReportes.ObtenerTodosAsync: the number is the
        // position in that ascending sequence, and the screen shows it the other way round
        var reportes = await _context.Reportes
            .AsNoTracking()
            .OrderBy(reporte => reporte.CreatedAt)
            .ThenBy(reporte => reporte.Id)
            .Select(ProyeccionReporte)
            .ToListAsync(ct);

        for (var indice = 0; indice < reportes.Count; indice++)
            reportes[indice].Numero = indice + 1;

        reportes.Reverse();
        return reportes;
    }

    public async Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasAsync(CancellationToken ct = default)
    {
        return await _context.Tareas
            .AsNoTracking()
            .OrderByDescending(tarea => tarea.CreatedAt)
            .Select(ProyeccionTarea)
            .ToListAsync(ct);
    }

    public async Task<Guid?> ObtenerCuadrillaDeUsuarioAsync(Guid idUsuarios, CancellationToken ct = default)
    {
        return await _context.Usuarios
            .AsNoTracking()
            .Where(usuario => usuario.Id == idUsuarios)
            .Select(usuario => usuario.CuadrillaId)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<IReadOnlyList<TareaPanelDto>> ObtenerTareasDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default)
    {
        return await _context.Tareas
            .AsNoTracking()
            .Where(tarea => tarea.CuadrillaId == cuadrillaId)
            .OrderByDescending(tarea => tarea.CreatedAt)
            .Select(ProyeccionTarea)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<ReportePanelDto>> ObtenerReportesDeCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default)
    {
        var reportes = await _context.Reportes
            .AsNoTracking()
            .Where(reporte => reporte.Tareas.Any(tarea => tarea.CuadrillaId == cuadrillaId))
            .OrderByDescending(reporte => reporte.CreatedAt)
            .ThenByDescending(reporte => reporte.Id)
            .Select(ProyeccionReporte)
            .ToListAsync(ct);

        if (reportes.Count == 0)
            return reportes;

        // the number is global (arrival over every report, not over the cuadrilla's reports), so the
        // ids are read in the exact order the COE list uses (CreatedAt, then Id) and their position is
        // the number. Reading the ordered ids avoids the correlated count, which could not break ties
        // between two reports sharing one CreatedAt tick and would then disagree with /api/reportes.
        var ordenados = await _context.Reportes
            .AsNoTracking()
            .OrderBy(reporte => reporte.CreatedAt)
            .ThenBy(reporte => reporte.Id)
            .Select(reporte => reporte.Id)
            .ToListAsync(ct);

        var numeroPorReporte = new Dictionary<Guid, int>(ordenados.Count);
        for (var posicion = 0; posicion < ordenados.Count; posicion++)
            numeroPorReporte[ordenados[posicion]] = posicion + 1;

        foreach (var reporte in reportes)
            reporte.Numero = numeroPorReporte.GetValueOrDefault(reporte.Id);

        return reportes;
    }

    public async Task<ContadoresPanelDto> ObtenerContadoresAsync(CancellationToken ct = default)
    {
        // sequential on purpose: every query shares the same DbContext, which does not allow
        // concurrent commands
        var reportesPorEstadoNivel = await _context.Reportes
            .AsNoTracking()
            .GroupBy(reporte => new { reporte.Estado, reporte.Nivel })
            .Select(grupo => new { grupo.Key.Estado, grupo.Key.Nivel, Total = grupo.Count() })
            .ToListAsync(ct);

        var reportesSinTarea = await _context.Reportes
            .AsNoTracking()
            .CountAsync(reporte => !reporte.Tareas.Any(), ct);

        var tareasPorEstado = await _context.Tareas
            .AsNoTracking()
            .GroupBy(tarea => tarea.Estado)
            .Select(grupo => new { Estado = grupo.Key, Total = grupo.Count() })
            .ToListAsync(ct);

        var tareasSinCuadrilla = await _context.Tareas
            .AsNoTracking()
            .CountAsync(tarea => tarea.CuadrillaId == null && tarea.Estado != EstadoTarea.Resuelto, ct);

        var zonasPorEstado = await _context.ZonasCortadas
            .AsNoTracking()
            .GroupBy(zona => zona.Estado)
            .Select(grupo => new { Estado = grupo.Key, Total = grupo.Count() })
            .ToListAsync(ct);

        var usuariosPorRol = await _context.Usuarios
            .AsNoTracking()
            .GroupBy(usuario => new { usuario.Rol, usuario.Activo })
            .Select(grupo => new { grupo.Key.Rol, grupo.Key.Activo, Total = grupo.Count() })
            .ToListAsync(ct);

        var cuadrillasActivas = await _context.Cuadrillas
            .AsNoTracking()
            .Where(cuadrilla => cuadrilla.Activa)
            .Select(cuadrilla => new { cuadrilla.Id, cuadrilla.Nombre })
            .ToListAsync(ct);

        var resueltasPorCuadrilla = await _context.Tareas
            .AsNoTracking()
            .Where(tarea => tarea.Estado == EstadoTarea.Resuelto && tarea.CuadrillaId != null)
            .GroupBy(tarea => tarea.CuadrillaId)
            .Select(grupo => new { CuadrillaId = grupo.Key, Resueltas = grupo.Count() })
            .OrderByDescending(fila => fila.Resueltas)
            .Take(TamanoRanking)
            .ToListAsync(ct);

        var reportesPorZona = await _context.Reportes
            .AsNoTracking()
            .Where(reporte => reporte.ZonaCortadaId != null)
            .GroupBy(reporte => reporte.ZonaCortadaId)
            .Select(grupo => new { ZonaId = grupo.Key, Reportes = grupo.Count() })
            .OrderByDescending(fila => fila.Reportes)
            .Take(TamanoRanking)
            .ToListAsync(ct);

        var idsZonas = reportesPorZona
            .Where(fila => fila.ZonaId.HasValue)
            .Select(fila => fila.ZonaId!.Value)
            .ToList();

        var descripcionPorZona = new Dictionary<Guid, string>();
        if (idsZonas.Count > 0)
        {
            var zonas = await _context.ZonasCortadas
                .AsNoTracking()
                .Where(zona => idsZonas.Contains(zona.Id))
                .Select(zona => new { zona.Id, zona.Descripcion })
                .ToListAsync(ct);

            descripcionPorZona = zonas.ToDictionary(zona => zona.Id, zona => zona.Descripcion);
        }

        var ultimosReportes = await _context.Reportes
            .AsNoTracking()
            .OrderByDescending(reporte => reporte.CreatedAt)
            .Take(TamanoUltimosReportes)
            .Select(reporte => new ReporteRecientePanelDto
            {
                Id = reporte.Id,
                Descripcion = reporte.Descripcion,
                Estado = reporte.Estado == EstadoReporte.Pendiente ? "Pendiente"
                    : reporte.Estado == EstadoReporte.Clasificado ? "Clasificado"
                    : "Error",
                Nivel = reporte.Nivel == NivelClasificacion.SinClasificar ? "SinClasificar"
                    : reporte.Nivel == NivelClasificacion.SePuedePasar ? "SePuedePasar"
                    : reporte.Nivel == NivelClasificacion.Precaucion ? "Precaucion"
                    : "NoSePuedePasar",
                Direccion = reporte.Direccion,
                CreatedAt = reporte.CreatedAt,
            })
            .ToListAsync(ct);

        // daily trend: the day bucket cannot be built in SQL because every DateTime goes through
        // ConvertidorFechaUtc (date functions on a converted property are not translatable), so the
        // window filter runs in SQL over the CreatedAt index and only that one column is returned
        var hoyLocal = DateTime.UtcNow.AddHours(OffsetCoeHoras).Date;
        var inicioLocal = hoyLocal.AddDays(-(DiasTendencia - 1));
        var desdeUtc = inicioLocal.AddHours(-OffsetCoeHoras);

        var creadosEn = await _context.Reportes
            .AsNoTracking()
            .Where(reporte => reporte.CreatedAt >= desdeUtc)
            .Select(reporte => reporte.CreatedAt)
            .ToListAsync(ct);

        var reportesPorDia = creadosEn
            .Select(fecha => fecha.AddHours(OffsetCoeHoras).Date)
            .Where(fecha => fecha >= inicioLocal && fecha <= hoyLocal)
            .GroupBy(fecha => fecha)
            .ToDictionary(grupo => grupo.Key, grupo => grupo.Count());

        var nombrePorCuadrilla = cuadrillasActivas.ToDictionary(cuadrilla => cuadrilla.Id, cuadrilla => cuadrilla.Nombre);

        return new ContadoresPanelDto
        {
            GeneradoEn = DateTime.UtcNow,
            Reportes = new ContadoresReportesPanelDto
            {
                Total = reportesPorEstadoNivel.Sum(fila => fila.Total),
                Pendientes = reportesPorEstadoNivel.Where(fila => fila.Estado == EstadoReporte.Pendiente).Sum(fila => fila.Total),
                Clasificados = reportesPorEstadoNivel.Where(fila => fila.Estado == EstadoReporte.Clasificado).Sum(fila => fila.Total),
                ConError = reportesPorEstadoNivel.Where(fila => fila.Estado == EstadoReporte.Error).Sum(fila => fila.Total),
                SinTarea = reportesSinTarea,
                PorNivel = new NivelesReportePanelDto
                {
                    SinClasificar = reportesPorEstadoNivel.Where(fila => fila.Nivel == NivelClasificacion.SinClasificar).Sum(fila => fila.Total),
                    SePuedePasar = reportesPorEstadoNivel.Where(fila => fila.Nivel == NivelClasificacion.SePuedePasar).Sum(fila => fila.Total),
                    Precaucion = reportesPorEstadoNivel.Where(fila => fila.Nivel == NivelClasificacion.Precaucion).Sum(fila => fila.Total),
                    NoSePuedePasar = reportesPorEstadoNivel.Where(fila => fila.Nivel == NivelClasificacion.NoSePuedePasar).Sum(fila => fila.Total),
                },
            },
            Tareas = new ContadoresTareasPanelDto
            {
                Total = tareasPorEstado.Sum(fila => fila.Total),
                Libres = tareasPorEstado.Where(fila => fila.Estado == EstadoTarea.Libre).Sum(fila => fila.Total),
                EnCamino = tareasPorEstado.Where(fila => fila.Estado == EstadoTarea.EnCamino).Sum(fila => fila.Total),
                Resueltas = tareasPorEstado.Where(fila => fila.Estado == EstadoTarea.Resuelto).Sum(fila => fila.Total),
                SinCuadrilla = tareasSinCuadrilla,
            },
            Zonas = new ContadoresZonasPanelDto
            {
                Vigentes = zonasPorEstado.Where(fila => fila.Estado == EstadoZonaCortada.Vigente).Sum(fila => fila.Total),
                Levantadas = zonasPorEstado.Where(fila => fila.Estado == EstadoZonaCortada.Levantado).Sum(fila => fila.Total),
            },
            Usuarios = new ContadoresUsuariosPanelDto
            {
                Total = usuariosPorRol.Sum(fila => fila.Total),
                Activos = usuariosPorRol.Where(fila => fila.Activo).Sum(fila => fila.Total),
                Personas = usuariosPorRol.Where(fila => fila.Rol == RolUsuario.Persona).Sum(fila => fila.Total),
                OperadoresCoe = usuariosPorRol.Where(fila => fila.Rol == RolUsuario.OperadorCoe).Sum(fila => fila.Total),
                Cuadrillas = usuariosPorRol.Where(fila => fila.Rol == RolUsuario.Cuadrilla).Sum(fila => fila.Total),
                Administradores = usuariosPorRol.Where(fila => fila.Rol == RolUsuario.Administrador).Sum(fila => fila.Total),
            },
            CuadrillasActivas = cuadrillasActivas.Count,
            UltimosReportes = ultimosReportes,
            RankingCuadrillas = resueltasPorCuadrilla
                .Where(fila => fila.CuadrillaId.HasValue)
                .Select(fila => new RankingCuadrillaPanelDto
                {
                    Nombre = nombrePorCuadrilla.TryGetValue(fila.CuadrillaId!.Value, out var nombre) ? nombre : CuadrillaSinNombre,
                    Resueltas = fila.Resueltas,
                })
                .ToList(),
            ZonasMasReportadas = reportesPorZona
                .Where(fila => fila.ZonaId.HasValue)
                .Select(fila => new ZonaReportadaPanelDto
                {
                    Descripcion = descripcionPorZona.TryGetValue(fila.ZonaId!.Value, out var descripcion) ? descripcion : ZonaSinDescripcion,
                    Reportes = fila.Reportes,
                })
                .ToList(),
            ReportesPorDia = Enumerable
                .Range(0, DiasTendencia)
                .Select(indice => inicioLocal.AddDays(indice))
                .Select(fecha => new TendenciaDiaPanelDto
                {
                    Fecha = fecha,
                    Reportes = reportesPorDia.GetValueOrDefault(fecha),
                })
                .ToList(),
        };
    }
}
