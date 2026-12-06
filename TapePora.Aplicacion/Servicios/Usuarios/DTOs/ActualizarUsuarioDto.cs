namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class ActualizarUsuarioDto
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string? NombreCompleto { get; set; }
    public string Rol { get; set; } = string.Empty;
    public Guid? CuadrillaId { get; set; }
    public string? NuevaContrasena { get; set; }
}