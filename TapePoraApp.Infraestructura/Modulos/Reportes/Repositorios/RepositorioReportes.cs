using TapePoraApp.Aplicacion.Modulos.Reportes.Interfaces;
using TapePoraApp.Dominio.Modulos.Reportes.Entities;

namespace TapePoraApp.Infraestructura.Modulos.Reportes.Repositorios;

public class RepositorioReportes : IRepositorioReportes
{
    public Reporte? ObtenerPorId(Guid id) => throw new NotImplementedException();
    public IReadOnlyList<Reporte> ObtenerTodos() => throw new NotImplementedException();
    public void Agregar(Reporte entidad) => throw new NotImplementedException();
}
