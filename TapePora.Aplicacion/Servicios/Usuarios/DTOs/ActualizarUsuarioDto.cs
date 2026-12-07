using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class ActualizarUsuarioDto
{
    [Required(ErrorMessage = "El nombre de usuario es obligatorio.")]
    [StringLength(100, ErrorMessage = "El nombre de usuario no puede superar los 100 caracteres.")]
    public string NombreUsuario { get; set; } = string.Empty;

    [StringLength(200, ErrorMessage = "El nombre completo no puede superar los 200 caracteres.")]
    public string? NombreCompleto { get; set; }

    [Required(ErrorMessage = "El rol es obligatorio.")]
    [StringLength(50, ErrorMessage = "El rol no puede superar los 50 caracteres.")]
    public string Rol { get; set; } = string.Empty;

    public Guid? CuadrillaId { get; set; }

    [StringLength(100, ErrorMessage = "La contraseña no puede superar los 100 caracteres.")]
    public string? NuevaContrasena { get; set; }
}
