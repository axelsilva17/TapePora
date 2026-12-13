using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Interfaces;

public interface IServicioAutenticacion
{
    Task<UsuarioDto?> IniciarSesionAsync(LoginDto dto, RolUsuario rol, CancellationToken ct = default);
    Task<UsuarioDto?> RegistrarPersonaAsync(RegistrarDto dto, CancellationToken ct = default);

    Task<string?> CrearResetClaveAsync(string nombreUsuario, CancellationToken ct = default);

    Task<bool> RestablecerClaveAsync(string resetToken, string nuevaContrasena, CancellationToken ct = default);
}
