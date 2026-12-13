using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.API.Servicios;

public interface IServicioTokenJwt
{
    (string Token, DateTimeOffset Expira) Crear(UsuarioDto usuario);
}
