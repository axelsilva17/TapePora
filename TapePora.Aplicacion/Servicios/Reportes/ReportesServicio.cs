using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Servicios.Reportes;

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
