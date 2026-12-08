using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.Usuarios.DTOs;

public class RestablecerClaveDto
{
    [Required(ErrorMessage = "El token de recuperación es obligatorio.")]
    public string ResetToken { get; set; } = string.Empty;

    [Required(ErrorMessage = "La nueva contraseña es obligatoria.")]
    [StringLength(100, MinimumLength = 6, ErrorMessage = "La nueva contraseña debe tener entre 6 y 100 caracteres.")]
    public string NuevaContrasena { get; set; } = string.Empty;
}
