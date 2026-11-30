using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Aplicacion.Interfaces;

/// <summary>Historial append-only: solo se agrega y se consulta, nunca se actualiza ni se borra.</summary>
public interface IRepositorioTareasEstadoHistorial
{
    Task AgregarAsync(TareaEstadoHistorial entidad, CancellationToken ct = default);

    Task<IReadOnlyList<TareaEstadoHistorial>> ObtenerPorTareaAsync(Guid tareaId, CancellationToken ct = default);
}
