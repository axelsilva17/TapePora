using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Interfaces;

public interface IServicioAutenticacion
{
    Task<UsuarioDto?> IniciarSesionAsync(LoginDto dto, RolUsuario rol, CancellationToken ct = default);
    Task<UsuarioDto?> RegistrarPersonaAsync(RegistrarDto dto, CancellationToken ct = default);

    /// <summary>Crea un token de recuperación (JWT reset) si el usuario existe y está activo; null si no.</summary>
    Task<string?> CrearResetClaveAsync(string nombreUsuario, CancellationToken ct = default);

    /// <summary>Verifica un reset token válido y actualiza la contraseña; false si no verifica.</summary>
    Task<bool> RestablecerClaveAsync(string resetToken, string nuevaContrasena, CancellationToken ct = default);
}
