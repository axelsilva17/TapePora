using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioZonasCortadas : IRepositorioBase<ZonaCortada>
{
    Task<IReadOnlyList<ZonaCortada>> ObtenerVigentesAsync(CancellationToken ct = default);
}
