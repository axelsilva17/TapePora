namespace TapePora.Aplicacion.Servicios.Reportes.DTOs;

public class ReporteDto
{
    public Guid Id { get; set; }

    // número secuencial derivado del orden de llegada (1 = primero en llegar)
    public int Numero { get; set; }

    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public string Estado { get; set; } = string.Empty;

    
    // dónde está el reporte: el mapa los necesita para dibujar el punto
    public double Lat { get; set; }
    public double Lng { get; set; }

    // el nivel del semáforo como texto ("SinClasificar", "SePuedePasar", "Precaucion", "NoSePuedePasar").
    // El mapa lo usa para elegir el color del punto
    public string Nivel { get; set; } = string.Empty;

    // la dirección escrita (puede venir null si el vecino solo marcó el punto en el mapa)
    public string? Direccion { get; set; }

    // cuándo se creó el reporte (para mostrar la hora en el popup del mapa)
    public DateTime CreatedAt { get; set; }

    // Resumen de la tarea operativa vinculada, si existe. Sirve para que COE vea rápido si ya fue atendido.
    public string? TareaEstado { get; set; }
    public Guid? TareaId { get; set; }

    // Zona oficial asociada, si el COE ya confirmó el corte.
    public Guid? ZonaCortadaId { get; set; }
}
