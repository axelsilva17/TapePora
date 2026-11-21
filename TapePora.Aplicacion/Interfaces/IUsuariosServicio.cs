using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IUsuariosServicio
{
    Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken ct = default);

    Task<int> ObtenerCantidadVecinosAsync(CancellationToken ct = default);
}
