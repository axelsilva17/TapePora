using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioReportes : IRepositorioBase<Reporte>
{
    Task<IReadOnlyList<Reporte>> ObtenerPorUsuarioAsync(Guid usuarioId, CancellationToken ct = default);
}