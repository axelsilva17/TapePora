namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

public class BorradorTareaDto
{
    public string Titulo { get; set; } = string.Empty;
    public string Instrucciones { get; set; } = string.Empty;
    public string Prioridad { get; set; } = "Normal";
    public string Mensaje { get; set; } = "Borrador sugerido; revisar antes de asignar.";
}
