using TapePoraApp.Aplicacion.Modulos.TareasCuadrillas.Interfaces;
using TapePoraApp.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePoraApp.Infraestructura.Modulos.TareasCuadrillas.Repositorios;

public class RepositorioTareasEnMemoria : IRepositorioTareas
{
    private readonly List<Tarea> _tareas = new();

    public Tarea? ObtenerPorId(Guid id) => _tareas.FirstOrDefault(t => t.Id == id);
    public IReadOnlyList<Tarea> ObtenerTodos() => _tareas;
    public void Agregar(Tarea entidad) => _tareas.Add(entidad);
}
