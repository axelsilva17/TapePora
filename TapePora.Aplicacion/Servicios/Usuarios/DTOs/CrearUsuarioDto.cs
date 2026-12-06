namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class CrearUsuarioDto
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string? NombreCompleto { get; set; }
    public string Contrasena { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public Guid? CuadrillaId { get; set; }
}