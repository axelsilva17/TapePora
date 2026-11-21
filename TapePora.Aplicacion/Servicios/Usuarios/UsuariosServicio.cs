using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Servicios.Usuarios;

public class UsuariosServicio : IUsuariosServicio
{
    private readonly IRepositorioUsuarios _repositorio;

    public UsuariosServicio(IRepositorioUsuarios repositorio)
    {
        _repositorio = repositorio;
    }

    public async Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var usuarios = await _repositorio.ObtenerTodosAsync(ct);

        return usuarios
            .Select(usuario => new UsuarioDto
            {
                Id = usuario.Id,
                NombreUsuario = usuario.NombreUsuario,
                Rol = usuario.Rol.ToString(),
            })
            .ToList();
    }

    public async Task<int> ObtenerCantidadVecinosAsync(CancellationToken ct = default)
        => await _repositorio.ContarPorRolAsync(RolUsuario.Persona, ct);
}
