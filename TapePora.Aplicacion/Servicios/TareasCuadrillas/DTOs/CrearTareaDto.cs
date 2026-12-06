using System.ComponentModel.DataAnnotations;

namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class CrearTareaDto
{
    // origen obligatorio de la tarea (el script exige id_reportes NOT NULL)
    public Guid ReporteId { get; set; }

    // si se deja vacío, el servicio toma la descripción del reporte
    [StringLength(500, ErrorMessage = "La descripción no puede superar los 500 caracteres.")]
    public string? Descripcion { get; set; }

    [StringLength(1000, ErrorMessage = "Las instrucciones no pueden superar los 1000 caracteres.")]
    public string? Instrucciones { get; set; }

    // NULL = la tarea se crea sin asignar
    public Guid? CuadrillaId { get; set; }
}
