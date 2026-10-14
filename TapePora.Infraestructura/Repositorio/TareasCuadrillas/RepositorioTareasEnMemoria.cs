using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Repositorio.TareasCuadrillas;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioTareasEnMemoria : IRepositorioTareas
{
    private readonly List<Tarea> _tareas = new();

    public Task<Tarea?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => Task.FromResult(_tareas.FirstOrDefault(tarea => tarea.Id == id));

    public Task<IReadOnlyList<Tarea>> ObtenerTodosAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Tarea>>(_tareas);

    public Task AgregarAsync(Tarea entidad, CancellationToken ct = default)
    {
        _tareas.Add(entidad);
        return Task.CompletedTask;
    }

    public Task ActualizarAsync(Tarea entidad, CancellationToken ct = default)
    {
        var indice = _tareas.FindIndex(tarea => tarea.Id == entidad.Id);

        if (indice >= 0)
            _tareas[indice] = entidad;

        return Task.CompletedTask;
    }

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        _tareas.RemoveAll(tarea => tarea.Id == id);
        return Task.CompletedTask;
    }
}
