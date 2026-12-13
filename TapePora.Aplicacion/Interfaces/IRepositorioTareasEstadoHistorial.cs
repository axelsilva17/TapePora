using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioTareasEstadoHistorial
{
    Task AgregarAsync(TareaEstadoHistorial entidad, CancellationToken ct = default);

    Task<IReadOnlyList<TareaEstadoHistorial>> ObtenerPorTareaAsync(Guid tareaId, CancellationToken ct = default);
}
