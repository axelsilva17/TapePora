namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class UsuarioDto
{
    public Guid Id { get; set; }
    public string NombreUsuario { get; set; } = string.Empty;
    public string? NombreCompleto { get; set; }
    public string Rol { get; set; } = string.Empty;
    public bool Activo { get; set; } = true;
    public Guid? CuadrillaId { get; set; }
}