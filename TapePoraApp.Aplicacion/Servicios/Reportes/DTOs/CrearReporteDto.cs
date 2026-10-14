namespace TapePoraApp.Aplicacion.Servicios.Reportes.DTOs;

public class CrearReporteDto
{
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
}
