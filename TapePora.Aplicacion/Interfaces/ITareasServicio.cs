using TapePora.Aplicacion.Servicios.Comun;
using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface ITareasServicio
{
    Task<TareaDto> CrearAsync(CrearTareaDto dto, Guid? idUsuarios, CancellationToken ct = default);

    Task<IReadOnlyList<TareaDto>> ObtenerTodosAsync(CancellationToken ct = default);

    Task<TareaDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default);

    Task<TareaDto?> ObtenerPorIdParaCuadrillaAsync(Guid id, Guid idUsuarios, CancellationToken ct = default);

    Task<TareaDto?> AsignarAsync(Guid id, AsignarTareaDto dto, Guid idUsuarios, CancellationToken ct = default);

    Task<TareaDto?> CambiarEstadoAsync(Guid id, CambiarEstadoTareaDto dto, Guid idUsuarios, CancellationToken ct = default);

    Task<IReadOnlyList<TareaDto>> ObtenerMiasAsync(Guid idUsuarios, CancellationToken ct = default);

    Task<IReadOnlyList<HistorialTareaDto>?> ObtenerHistorialAsync(Guid id, CancellationToken ct = default);

    Task<ResultadoEliminacion> EliminarAsync(Guid id, CancellationToken ct = default);
}
