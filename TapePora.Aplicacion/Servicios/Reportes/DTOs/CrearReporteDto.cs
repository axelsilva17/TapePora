using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.Reportes.DTOs;

public class CrearReporteDto
{
    [Required(ErrorMessage = "La descripción es obligatoria.")]
    [StringLength(500, ErrorMessage = "La descripción no puede superar los 500 caracteres.")]
    public string Descripcion { get; set; } = string.Empty;

    [StringLength(1000, ErrorMessage = "La URL de la foto no puede superar los 1000 caracteres.")]
    public string? FotoUrl { get; set; }

    [Range(-90, 90, ErrorMessage = "La latitud debe estar entre -90 y 90.")]
    public double Lat { get; set; }

    [Range(-180, 180, ErrorMessage = "La longitud debe estar entre -180 y 180.")]
    public double Lng { get; set; }

    // la dirección escrita por el vecino; es opcional porque puede marcar solo el punto en el mapa
    [StringLength(300, ErrorMessage = "La dirección no puede superar los 300 caracteres.")]
    public string? Direccion { get; set; }
}

public class ActualizarClasificacionReporteDto
{
    [Required(ErrorMessage = "El nivel es obligatorio.")]
    [StringLength(50, ErrorMessage = "El nivel no puede superar los 50 caracteres.")]
    public string Nivel { get; set; } = string.Empty;
}
