namespace TapePoraApp.Aplicacion.Servicios.Reportes.DTOs;

public class ReporteDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public string Estado { get; set; } = string.Empty;
}
