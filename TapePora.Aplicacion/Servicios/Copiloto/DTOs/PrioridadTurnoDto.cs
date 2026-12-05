namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Prioridad del turno. Las reglas eligen qué entra y el orden; la IA solo redacta el motivo.
public class PrioridadTurnoDto
{
    public string Clave { get; set; } = string.Empty;
    public string Titulo { get; set; } = string.Empty;

    // Motivo listo para mostrar: redactado por IA si hay una respuesta válida; si no, fallback por reglas.
    public string Motivo { get; set; } = string.Empty;

    public bool Critica { get; set; }
    public string Ruta { get; set; } = string.Empty;
    public int Peso { get; set; }

    // Milisegundos Unix, igual que la salida `desde` del cálculo del frontend.
    public long Desde { get; set; }

    // Motivo original generado por reglas; siempre presente.
    public string MotivoRegla { get; set; } = string.Empty;

    // Motivo redactado por IA; null si se usa fallback por reglas.
    public string? MotivoIa { get; set; }
}
