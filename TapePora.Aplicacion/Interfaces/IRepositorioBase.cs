namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioBase<T>
{
    Task<T?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<T>> ObtenerTodosAsync(CancellationToken ct = default);
    Task AgregarAsync(T entidad, CancellationToken ct = default);
    Task ActualizarAsync(T entidad, CancellationToken ct = default);
    Task EliminarAsync(Guid id, CancellationToken ct = default);
}
