namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

/// <summary>Vincula un reporte y/o una tarea existentes a una zona ya creada.</summary>
public class VincularZonaCortadaDto
{
    public Guid? ReporteId { get; set; }
    public Guid? TareaId { get; set; }
}
