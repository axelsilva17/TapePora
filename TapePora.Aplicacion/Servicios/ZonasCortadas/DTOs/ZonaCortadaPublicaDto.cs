namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

/// <summary>Datos mínimos que ve el mapa público: sin IDs internos ni datos de usuarios.</summary>
public class ZonaCortadaPublicaDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public DateTime CreatedAt { get; set; }
}
