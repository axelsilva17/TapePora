namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

public class ZonaCortadaPublicaDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public DateTime CreatedAt { get; set; }
}
