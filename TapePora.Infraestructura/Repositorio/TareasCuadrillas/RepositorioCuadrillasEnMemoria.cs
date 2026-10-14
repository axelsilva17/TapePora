using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Repositorio.TareasCuadrillas;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioCuadrillasEnMemoria : IRepositorioCuadrillas
{
    private readonly List<Cuadrilla> _cuadrillas = new();

    public Task<Cuadrilla?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => Task.FromResult(_cuadrillas.FirstOrDefault(cuadrilla => cuadrilla.Id == id));

    public Task<IReadOnlyList<Cuadrilla>> ObtenerTodosAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Cuadrilla>>(_cuadrillas);

    public Task AgregarAsync(Cuadrilla entidad, CancellationToken ct = default)
    {
        _cuadrillas.Add(entidad);
        return Task.CompletedTask;
    }

    public Task ActualizarAsync(Cuadrilla entidad, CancellationToken ct = default)
    {
        var indice = _cuadrillas.FindIndex(cuadrilla => cuadrilla.Id == entidad.Id);

        if (indice >= 0)
            _cuadrillas[indice] = entidad;

        return Task.CompletedTask;
    }

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        _cuadrillas.RemoveAll(cuadrilla => cuadrilla.Id == id);
        return Task.CompletedTask;
    }
}
