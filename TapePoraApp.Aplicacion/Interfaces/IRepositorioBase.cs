namespace TapePoraApp.Aplicacion.Interfaces;

public interface IRepositorioBase<T>
{
    T? ObtenerPorId(Guid id);
    IReadOnlyList<T> ObtenerTodos();
    void Agregar(T entidad);
}
