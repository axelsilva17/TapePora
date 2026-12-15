namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

public class ZonaCortadaPublicaDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }

    // La cuadra cortada: la calle y sus puntos ([latitud, longitud]), resueltos una sola vez
    // y guardados con la zona. Puntos vacío = la zona todavía no tiene geometría y el mapa
    // usa el respaldo /api/mapa/cuadra.
    public string? NombreCalle { get; set; }
    public List<double[]> Puntos { get; set; } = new();

    public DateTime CreatedAt { get; set; }
}
