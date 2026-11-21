using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Interfaces;

public interface IRepositorioUsuarios : IRepositorioBase<Usuario>
{
    Task<Usuario?> ObtenerPorNombreUsuarioAsync(string nombreUsuario, CancellationToken ct = default);

    Task<int> ContarPorRolAsync(RolUsuario rol, CancellationToken ct = default);
}
