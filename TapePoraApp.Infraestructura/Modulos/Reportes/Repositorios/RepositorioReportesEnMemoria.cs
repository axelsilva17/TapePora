using TapePoraApp.Aplicacion.Modulos.Reportes.Interfaces;
using TapePoraApp.Dominio.Modulos.Reportes.Entities;

namespace TapePoraApp.Infraestructura.Modulos.Reportes.Repositorios;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioReportesEnMemoria : IRepositorioReportes
{
    private readonly List<Reporte> _reportes = new();

    public Reporte? ObtenerPorId(Guid id) => _reportes.FirstOrDefault(r => r.Id == id);
    public IReadOnlyList<Reporte> ObtenerTodos() => _reportes;
    public void Agregar(Reporte entidad) => _reportes.Add(entidad);
}
