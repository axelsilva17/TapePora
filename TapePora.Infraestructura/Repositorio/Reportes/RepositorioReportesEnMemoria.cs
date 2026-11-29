using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Repositorio.Reportes;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioReportesEnMemoria : IRepositorioReportes
{
    private readonly List<Reporte> _reportes = new();

    public Task<Reporte?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => Task.FromResult(_reportes.FirstOrDefault(reporte => reporte.Id == id));

    public Task<IReadOnlyList<Reporte>> ObtenerTodosAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Reporte>>(_reportes.OrderBy(r => r.CreatedAt).ThenBy(r => r.Id).ToList());

    public Task<IReadOnlyList<Reporte>> ObtenerPorUsuarioAsync(Guid usuarioId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Reporte>>(_reportes
            .Where(r => r.IdUsuarios == usuarioId)
            .OrderBy(r => r.CreatedAt)
            .ThenBy(r => r.Id)
            .ToList());

    public Task AgregarAsync(Reporte entidad, CancellationToken ct = default)
    {
        _reportes.Add(entidad);
        return Task.CompletedTask;
    }

    public Task ActualizarAsync(Reporte entidad, CancellationToken ct = default)
    {
        var indice = _reportes.FindIndex(reporte => reporte.Id == entidad.Id);

        if (indice >= 0)
            _reportes[indice] = entidad;

        return Task.CompletedTask;
    }

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        _reportes.RemoveAll(reporte => reporte.Id == id);
        return Task.CompletedTask;
    }
}
