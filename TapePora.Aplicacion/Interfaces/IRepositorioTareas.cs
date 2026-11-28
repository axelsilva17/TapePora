using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioTareas : IRepositorioBase<Tarea>
{
    Task<IReadOnlyList<Tarea>> ObtenerPorCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default);

    Task<IReadOnlyList<Tarea>> ObtenerPorReporteAsync(Guid reporteId, CancellationToken ct = default);
}
