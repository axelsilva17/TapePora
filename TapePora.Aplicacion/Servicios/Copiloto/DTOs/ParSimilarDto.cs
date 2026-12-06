namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Dos reportes que podrían ser el mismo hecho aunque no caigan en la regla de 50 m / 2 h.
// La IA solo propone el par y un motivo; el operador decide si los une o no.
public class ParSimilarDto
{
    public Guid ReporteAId { get; set; }
    public Guid ReporteBId { get; set; }

    // distancia en metros entre los dos puntos
    public double DistanciaMetros { get; set; }

    // frase corta en español que explica por qué se parecen
    public string Motivo { get; set; } = string.Empty;
}
