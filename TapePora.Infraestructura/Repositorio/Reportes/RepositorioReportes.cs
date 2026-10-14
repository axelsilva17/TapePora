using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Repositorio.Reportes;

public class RepositorioReportes : IRepositorioReportes
{
    public Reporte? ObtenerPorId(Guid id) => throw new NotImplementedException();
    public IReadOnlyList<Reporte> ObtenerTodos() => throw new NotImplementedException();
    public void Agregar(Reporte entidad) => throw new NotImplementedException();
}
