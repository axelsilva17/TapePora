using TapePoraApp.Aplicacion.Modulos.TareasCuadrillas.Interfaces;
using TapePoraApp.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePoraApp.Infraestructura.Modulos.TareasCuadrillas.Repositorios;

public class RepositorioCuadrillasEnMemoria : IRepositorioCuadrillas
{
    private readonly List<Cuadrilla> _cuadrillas = new();

    public Cuadrilla? ObtenerPorId(Guid id) => _cuadrillas.FirstOrDefault(c => c.Id == id);
    public IReadOnlyList<Cuadrilla> ObtenerTodos() => _cuadrillas;
    public void Agregar(Cuadrilla entidad) => _cuadrillas.Add(entidad);
}
