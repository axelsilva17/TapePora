using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class CambiarEstadoTareaDto
{
    // texto del enum: Libre, EnCamino o Resuelto
    [Required(ErrorMessage = "El estado es obligatorio.")]
    [StringLength(50, ErrorMessage = "El estado no puede superar los 50 caracteres.")]
    public string Estado { get; set; } = string.Empty;

    [StringLength(500, ErrorMessage = "La observación no puede superar los 500 caracteres.")]
    public string? Observacion { get; set; }
}
