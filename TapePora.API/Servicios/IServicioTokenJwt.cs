using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.API.Servicios;

/// <summary>Emite el JWT de sesión y su vencimiento.</summary>
public interface IServicioTokenJwt
{
    (string Token, DateTimeOffset Expira) Crear(UsuarioDto usuario);
}
