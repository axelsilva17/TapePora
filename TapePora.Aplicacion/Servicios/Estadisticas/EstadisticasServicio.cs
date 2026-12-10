using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Estadisticas.DTOs;
using TapePora.Dominio.Modulos.Reportes.Enums;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;
using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Dominio.Modulos.ZonasCortadas.Enums;

namespace TapePora.Aplicacion.Servicios.Estadisticas;

public class EstadisticasServicio : IEstadisticasServicio
{
    private readonly IRepositorioReportes _reportes;
    private readonly IRepositorioTareas _tareas;
    private readonly IRepositorioZonasCortadas _zonas;
    private readonly IRepositorioUsuarios _usuarios;
    private readonly IRepositorioCuadrillas _cuadrillas;

    public EstadisticasServicio(
        IRepositorioReportes reportes,
        IRepositorioTareas tareas,
        IRepositorioZonasCortadas zonas,
        IRepositorioUsuarios usuarios,
        IRepositorioCuadrillas cuadrillas)
    {
        _reportes = reportes;
        _tareas = tareas;
        _zonas = zonas;
        _usuarios = usuarios;
        _cuadrillas = cuadrillas;
    }

    public async Task<ResumenEstadisticasDto> ObtenerResumenAsync(CancellationToken ct = default)
    {
        // Secuencial a propósito: todos los repositorios comparten el mismo DbContext,
        // que no admite consultas concurrentes.
        var reportes = await _reportes.ObtenerTodosAsync(ct);
        var tareas = await _tareas.ObtenerTodosAsync(ct);
        var zonas = await _zonas.ObtenerTodosAsync(ct);
        var usuarios = await _usuarios.ObtenerTodosAsync(ct);
        var cuadrillas = await _cuadrillas.ObtenerActivasAsync(ct);

        // un reporte está "sin tarea" cuando ninguna tarea apunta a él
        var reportesConTarea = new HashSet<Guid>(tareas.Select(tarea => tarea.ReporteId));

        var resumen = new ResumenEstadisticasDto
        {
            GeneradoEn = DateTime.UtcNow,
            Reportes = new ResumenReportesDto
            {
                Total = reportes.Count,
                Pendientes = reportes.Count(reporte => reporte.Estado == EstadoReporte.Pendiente),
                Clasificados = reportes.Count(reporte => reporte.Estado == EstadoReporte.Clasificado),
                ConError = reportes.Count(reporte => reporte.Estado == EstadoReporte.Error),
                SinTarea = reportes.Count(reporte => !reportesConTarea.Contains(reporte.Id)),
                PorNivel = new NivelesReporteDto
                {
                    SinClasificar = reportes.Count(reporte => reporte.Nivel == NivelClasificacion.SinClasificar),
                    SePuedePasar = reportes.Count(reporte => reporte.Nivel == NivelClasificacion.SePuedePasar),
                    Precaucion = reportes.Count(reporte => reporte.Nivel == NivelClasificacion.Precaucion),
                    NoSePuedePasar = reportes.Count(reporte => reporte.Nivel == NivelClasificacion.NoSePuedePasar),
                },
            },
            Tareas = new ResumenTareasDto
            {
                Total = tareas.Count,
                Libres = tareas.Count(tarea => tarea.Estado == EstadoTarea.Libre),
                EnCamino = tareas.Count(tarea => tarea.Estado == EstadoTarea.EnCamino),
                Resueltas = tareas.Count(tarea => tarea.Estado == EstadoTarea.Resuelto),
                // pendiente de asignación: sin cuadrilla y todavía sin resolver
                SinCuadrilla = tareas.Count(tarea => tarea.CuadrillaId is null && tarea.Estado != EstadoTarea.Resuelto),
            },
            Zonas = new ResumenZonasDto
            {
                Vigentes = zonas.Count(zona => zona.Estado == EstadoZonaCortada.Vigente),
                Levantadas = zonas.Count(zona => zona.Estado == EstadoZonaCortada.Levantado),
            },
            Usuarios = new ResumenUsuariosDto
            {
                Total = usuarios.Count,
                Activos = usuarios.Count(usuario => usuario.Activo),
                Personas = usuarios.Count(usuario => usuario.Rol == RolUsuario.Persona),
                OperadoresCoe = usuarios.Count(usuario => usuario.Rol == RolUsuario.OperadorCoe),
                Cuadrillas = usuarios.Count(usuario => usuario.Rol == RolUsuario.Cuadrilla),
                Administradores = usuarios.Count(usuario => usuario.Rol == RolUsuario.Administrador),
            },
            CuadrillasActivas = cuadrillas.Count,
        };

        // últimos reportes para la lista del panel, sin exponer datos sensibles
        resumen.UltimosReportes = reportes
            .OrderByDescending(reporte => reporte.CreatedAt)
            .Take(5)
            .Select(reporte => new ReporteRecienteDto
            {
                Id = reporte.Id,
                Descripcion = reporte.Descripcion,
                Estado = reporte.Estado.ToString(),
                Nivel = reporte.Nivel.ToString(),
                Direccion = reporte.Direccion,
                CreatedAt = reporte.CreatedAt,
            })
            .ToList();

        // Ranking de cuadrillas por tareas resueltas (el nombre sale de las cuadrillas activas).
        var nombreCuadrilla = cuadrillas.ToDictionary(cuadrilla => cuadrilla.Id, cuadrilla => cuadrilla.Nombre);
        resumen.RankingCuadrillas = tareas
            .Where(tarea => tarea.Estado == EstadoTarea.Resuelto && tarea.CuadrillaId.HasValue)
            .GroupBy(tarea => tarea.CuadrillaId!.Value)
            .Select(grupo => new RankingCuadrillaDto
            {
                Nombre = nombreCuadrilla.TryGetValue(grupo.Key, out var nombre) ? nombre : "Cuadrilla sin nombre",
                Resueltas = grupo.Count(),
            })
            .OrderByDescending(fila => fila.Resueltas)
            .Take(5)
            .ToList();

        // Zonas cortadas con más reportes asociados.
        var descripcionZona = zonas.ToDictionary(zona => zona.Id, zona => zona.Descripcion);
        resumen.ZonasMasReportadas = reportes
            .Where(reporte => reporte.ZonaCortadaId.HasValue)
            .GroupBy(reporte => reporte.ZonaCortadaId!.Value)
            .Select(grupo => new ZonaReportadaDto
            {
                Descripcion = descripcionZona.TryGetValue(grupo.Key, out var descripcion) ? descripcion : "Zona sin descripción",
                Reportes = grupo.Count(),
            })
            .OrderByDescending(fila => fila.Reportes)
            .Take(5)
            .ToList();

        // Tendencia: reportes creados por día en los últimos 7 días (incluye los días en cero).
        // Se agrupa por fecha local del COE (UTC-3) para que el "día" coincida con el del operador.
        const int offsetCoe = -3;
        var hoyLocal = DateTime.UtcNow.AddHours(offsetCoe).Date;
        var inicioLocal = hoyLocal.AddDays(-6);
        var reportesPorFecha = reportes
            .Select(reporte => reporte.CreatedAt.AddHours(offsetCoe).Date)
            .Where(fecha => fecha >= inicioLocal && fecha <= hoyLocal)
            .GroupBy(fecha => fecha)
            .ToDictionary(grupo => grupo.Key, grupo => grupo.Count());
        resumen.ReportesPorDia = Enumerable
            .Range(0, 7)
            .Select(indice => inicioLocal.AddDays(indice))
            .Select(fecha => new TendenciaDiaDto
            {
                Fecha = fecha,
                Reportes = reportesPorFecha.TryGetValue(fecha, out var cantidad) ? cantidad : 0,
            })
            .ToList();

        return resumen;
    }
}
