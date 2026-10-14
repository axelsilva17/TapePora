using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Repositorio.ZonasCortadas;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioZonasCortadasEnMemoria : IRepositorioZonasCortadas
{
    private readonly List<ZonaCortada> _zonas = new();

    public Task<ZonaCortada?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => Task.FromResult(_zonas.FirstOrDefault(zona => zona.Id == id));

    public Task<IReadOnlyList<ZonaCortada>> ObtenerTodosAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ZonaCortada>>(_zonas);

    public Task AgregarAsync(ZonaCortada entidad, CancellationToken ct = default)
    {
        _zonas.Add(entidad);
        return Task.CompletedTask;
    }

    public Task ActualizarAsync(ZonaCortada entidad, CancellationToken ct = default)
    {
        var indice = _zonas.FindIndex(zona => zona.Id == entidad.Id);

        if (indice >= 0)
            _zonas[indice] = entidad;

        return Task.CompletedTask;
    }

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        _zonas.RemoveAll(zona => zona.Id == id);
        return Task.CompletedTask;
    }
}
