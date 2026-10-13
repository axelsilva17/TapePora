namespace TapePoraApp.Aplicacion.Modulos.Reportes.DTOs;

public class ReporteDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public string Estado { get; set; } = string.Empty;
}
