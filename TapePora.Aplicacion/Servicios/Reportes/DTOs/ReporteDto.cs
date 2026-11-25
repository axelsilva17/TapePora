namespace TapePora.Aplicacion.Servicios.Reportes.DTOs;

public class ReporteDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public string Estado { get; set; } = string.Empty;

    
    // dónde está el reporte: el mapa los necesita para dibujar el punto
    public double? Lat { get; set; }
    public double? Lng { get; set; }

    // el nivel del semáforo como texto ("SinClasificar", "SePuedePasar", "Precaucion", "NoSePuedePasar").
    // El mapa lo usa para elegir el color del punto
    public string Nivel { get; set; } = string.Empty;

    // la dirección escrita (puede venir null si el vecino solo marcó el punto en el mapa)
    public string? Direccion { get; set; }

    // cuándo se creó el reporte (para mostrar la hora en el popup del mapa)
    public DateTime CreatedAt { get; set; }
}
