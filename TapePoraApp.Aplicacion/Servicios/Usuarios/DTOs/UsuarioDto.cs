namespace TapePoraApp.Aplicacion.Servicios.Usuarios.DTOs;

public class UsuarioDto
{
    public Guid Id { get; set; }
    public string NombreUsuario { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
}
