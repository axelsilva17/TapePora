namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

public class ZonaCortadaSugeridaDto
{
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public List<Guid> ReporteIds { get; set; } = new();
    public string Mensaje { get; set; } = string.Empty;
}
