namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class LoginDto
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string Clave { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
}
