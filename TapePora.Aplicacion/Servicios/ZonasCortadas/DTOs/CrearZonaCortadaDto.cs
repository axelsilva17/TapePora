namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

public class CrearZonaCortadaDto
{
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }

    // reporte que se usa como evidencia para crear la zona; opcional
    public Guid? ReporteId { get; set; }

    // tarea existente que también queda vinculada a la zona; requiere ReporteId
    public Guid? TareaId { get; set; }
}
