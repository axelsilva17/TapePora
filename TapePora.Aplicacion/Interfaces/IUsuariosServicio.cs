using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface IUsuariosServicio
{
    // Ya existían: no tocar
    Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken ct = default);

    Task<int> ObtenerCantidadVecinosAsync(CancellationToken ct = default);

    // CRUD de administración
    Task<UsuarioDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default);

    Task<UsuarioDto> CrearAsync(CrearUsuarioDto dto, CancellationToken ct = default);

    Task<UsuarioDto?> ActualizarAsync(Guid id, ActualizarUsuarioDto dto, CancellationToken ct = default);

    Task<bool> DesactivarAsync(Guid id, CancellationToken ct = default);

    Task<bool> ReactivarAsync(Guid id, CancellationToken ct = default);
}