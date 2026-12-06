using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

public class CrearZonaCortadaDto
{
    [Required(ErrorMessage = "La descripción es obligatoria.")]
    [StringLength(500, ErrorMessage = "La descripción no puede superar los 500 caracteres.")]
    public string Descripcion { get; set; } = string.Empty;

    [StringLength(300, ErrorMessage = "La dirección no puede superar los 300 caracteres.")]
    public string? Direccion { get; set; }

    [Range(-90, 90, ErrorMessage = "La latitud debe estar entre -90 y 90.")]
    public double Lat { get; set; }

    [Range(-180, 180, ErrorMessage = "La longitud debe estar entre -180 y 180.")]
    public double Lng { get; set; }

    // reporte que se usa como evidencia para crear la zona; opcional
    public Guid? ReporteId { get; set; }

    // tarea existente que también queda vinculada a la zona; requiere ReporteId
    public Guid? TareaId { get; set; }
}
