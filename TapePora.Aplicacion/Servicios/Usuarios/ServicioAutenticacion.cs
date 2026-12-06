using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Servicios.Usuarios;

public class ServicioAutenticacion : IServicioAutenticacion
{
    private readonly IRepositorioUsuarios _repositorio;
    private readonly IServicioClaves _claves;

    public ServicioAutenticacion(IRepositorioUsuarios repositorio, IServicioClaves claves)
    {
        _repositorio = repositorio;
        _claves = claves;
    }

    public async Task<UsuarioDto?> IniciarSesionAsync(LoginDto dto, RolUsuario rol, CancellationToken ct = default)
    {
        var nombreUsuario = (dto.NombreUsuario ?? string.Empty).Trim().ToLowerInvariant();
        var usuario = await _repositorio.ObtenerPorNombreUsuarioAsync(nombreUsuario, ct);
        
        if (usuario is null || usuario.Rol != rol || !usuario.Activo)
        return null;

        if (!_claves.Verificar(dto.Clave ?? string.Empty, usuario.ClaveHash))
            return null;

        return Mapear(usuario);
    }

    public async Task<UsuarioDto?> RegistrarPersonaAsync(RegistrarDto dto, CancellationToken ct = default)
    {
        var nombreUsuario = (dto.NombreUsuario ?? string.Empty).Trim().ToLowerInvariant();

        if (await _repositorio.ObtenerPorNombreUsuarioAsync(nombreUsuario, ct) is not null)
            return null;

        // La entidad Usuario no tiene columnas de nombre ni apellido: solo se persiste nombreUsuario.
        var usuario = new Usuario
        {
            NombreUsuario = nombreUsuario,
            ClaveHash = _claves.Hash(dto.Clave ?? string.Empty),
            Rol = RolUsuario.Persona,
        };

        await _repositorio.AgregarAsync(usuario, ct);
        return Mapear(usuario);
    }

    private static UsuarioDto Mapear(Usuario usuario) => new()
{
    Id = usuario.Id,
    NombreUsuario = usuario.NombreUsuario,
    NombreCompleto = usuario.NombreCompleto,
    Rol = usuario.Rol.ToString(),
    Activo = usuario.Activo,
    CuadrillaId = usuario.CuadrillaId,
};
}
