namespace TapePora.Aplicacion.Servicios.Mapa.DTOs;

public class PuntoMapaPublicoDto
{
    public double Lat { get; set; }
    public double Lng { get; set; }

    public string Nivel { get; set; } = string.Empty;
}
