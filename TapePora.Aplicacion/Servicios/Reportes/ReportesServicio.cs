
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.Reportes.Enums;

namespace TapePora.Aplicacion.Servicios.Reportes;

public class ReportesServicio : IReportesServicio
{
    private readonly IRepositorioReportes _repositorio;

    public ReportesServicio(IRepositorioReportes repositorio)
    {
        _repositorio = repositorio;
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

                // devuelvo el reporte recién creado, convertido a DTO con mi método
        return ADto(nuevoReporte);
    }

    public async Task<ReporteDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        var reporte = await _repositorio.ObtenerPorIdAsync(id, ct);

        // si no existe devuelvo null para que el controller responda 404
        return reporte is null ? null : ADto(reporte);
    }

    public async Task<IReadOnlyList<ReporteDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);

       
        // convierto cada reporte a DTO con mi método ADto (es como .Select(r => ADto(r)), pero más corto)
        return reportes.Select(ADto).ToList();
    }

        // convierte la entidad Reporte (lo que está en la base) en ReporteDto (lo que devuelve la API).
    // Lo hago en UN solo lugar para no repetir el mismo código al crear y al listar.
    // private static = solo se usa adentro de esta clase y no necesita nada de la instancia (como _repositorio)
    private static ReporteDto ADto(Reporte reporte)
    {
        return new ReporteDto
        {
            Id = reporte.Id,
            Descripcion = reporte.Descripcion,
            FotoUrl = reporte.FotoUrl,
            Estado = reporte.Estado.ToString(),
            Lat = reporte.Lat,
            Lng = reporte.Lng,
            Nivel = reporte.Nivel.ToString(), // el enum pasa a texto, ej: NivelClasificacion.Precaucion → "Precaucion"
            Direccion = reporte.Direccion,
            CreatedAt = reporte.CreatedAt,
        };
    }
}