using TapePoraApp.Aplicacion.Interfaces;
using TapePoraApp.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePoraApp.Infraestructura.Repositorio.ZonasCortadas;

public class RepositorioZonasCortadasEnMemoria : IRepositorioZonasCortadas
{
    private readonly List<ZonaCortada> _zonas = new();

    public ZonaCortada? ObtenerPorId(Guid id) => _zonas.FirstOrDefault(z => z.Id == id);
    public IReadOnlyList<ZonaCortada> ObtenerTodos() => _zonas;
    public void Agregar(ZonaCortada entidad) => _zonas.Add(entidad);
}
