using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioCuadrillas : IRepositorioBase<Cuadrilla>
{
    Task<IReadOnlyList<Cuadrilla>> ObtenerActivasAsync(CancellationToken ct = default);
}
