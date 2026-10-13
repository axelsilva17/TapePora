using TapePoraApp.Aplicacion.Modulos.Reportes.DTOs;
using TapePoraApp.Aplicacion.Modulos.Reportes.Interfaces;

namespace TapePoraApp.Aplicacion.Modulos.Reportes.Servicios;

public class ReportesServicio : IReportesServicio
{
    private readonly IRepositorioReportes _repositorio;

    public ReportesServicio(IRepositorioReportes repositorio)
    {
        _repositorio = repositorio;
    }

    public Task<ReporteDto> CrearAsync(CrearReporteDto dto, CancellationToken ct = default)
        => throw new NotImplementedException();

    public IReadOnlyList<ReporteDto> ObtenerTodos()
        => throw new NotImplementedException();
}
