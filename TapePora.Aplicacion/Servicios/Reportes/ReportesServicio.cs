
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

    public async Task<ReporteDto> CrearAsync(CrearReporteDto dto, CancellationToken ct = default)
    {
        // Creamos la entidad con las coordenadas y estado inicial Pendiente
        var nuevoReporte = new Reporte
        {
            Descripcion = dto.Descripcion,
            FotoUrl = dto.FotoUrl,
            Lat = dto.Lat,
            Lng = dto.Lng,
            Estado = EstadoReporte.Pendiente
        };

        await _repositorio.AgregarAsync(nuevoReporte, ct);

        return new ReporteDto
        {
            Id = nuevoReporte.Id,
            Descripcion = nuevoReporte.Descripcion,
            FotoUrl = nuevoReporte.FotoUrl,
            Estado = nuevoReporte.Estado.ToString()
        };
    }

    public async Task<IReadOnlyList<ReporteDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);

        // Proyectamos (con .Select de LINQ que vimos en el cuestionario!) cada reporte a DTO
        return reportes.Select(r => new ReporteDto
        {
            Id = r.Id,
            Descripcion = r.Descripcion,
            FotoUrl = r.FotoUrl,
            Estado = r.Estado.ToString()
        }).ToList();
    }
}