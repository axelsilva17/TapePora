using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Repositorio.Reportes;

/// <summary>Repositorio EF Core del módulo Reportes. Pendiente de implementación.</summary>
public class RepositorioReportes : IRepositorioReportes
{
    // Pendiente de implementación: inyectar AppDbContext y usar las consultas async de EF Core.

    public Task<Reporte?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => throw new NotImplementedException();

    public Task<IReadOnlyList<Reporte>> ObtenerTodosAsync(CancellationToken ct = default)
        => throw new NotImplementedException();

    public Task AgregarAsync(Reporte entidad, CancellationToken ct = default)
        => throw new NotImplementedException();

    public Task ActualizarAsync(Reporte entidad, CancellationToken ct = default)
        => throw new NotImplementedException();

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
        => throw new NotImplementedException();
}
