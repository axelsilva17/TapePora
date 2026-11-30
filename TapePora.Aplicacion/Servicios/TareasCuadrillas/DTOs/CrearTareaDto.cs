namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class CrearTareaDto
{
    // origen obligatorio de la tarea (el script exige id_reportes NOT NULL)
    public Guid ReporteId { get; set; }

    // si se deja vacío, el servicio toma la descripción del reporte
    public string? Descripcion { get; set; }

    public string? Instrucciones { get; set; }

    // NULL = la tarea se crea sin asignar
    public Guid? CuadrillaId { get; set; }
}
