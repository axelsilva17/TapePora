using TapePoraApp.Dominio.Shared;

namespace TapePoraApp.Dominio.Modulos.Reportes.Entities;

public class Reporte : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public EstadoReporte Estado { get; set; } = EstadoReporte.Pendiente;
    public string? ProveedorIa { get; set; }
}