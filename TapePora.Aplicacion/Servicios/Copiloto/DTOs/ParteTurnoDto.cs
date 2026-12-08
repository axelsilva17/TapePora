namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Parte de turno del COE: un texto para leer al cambiar de turno.
// La IA solo redacta con los datos que le pasamos; si falla, el texto se arma por reglas.
public class ParteTurnoDto
{
    // ventana de tiempo que cubre el parte
    public DateTime Desde { get; set; }
    public DateTime Hasta { get; set; }

    // S10: turno de la ventana (en el relevo, el del turno anterior) y ventana en hora local
    // del COE ("07:00 a 15:00") para el encabezado; null si no hay turno definido.
    public string? TurnoNombre { get; set; }
    public string? Ventana { get; set; }

    // agregados numéricos de los reportes en la ventana
    public int Total { get; set; }
    public int Criticos { get; set; }
    public int SinClasificar { get; set; }

    // estado operativo al momento de armar el parte
    public int ZonasVigentes { get; set; }
    public int TareasAbiertas { get; set; }
    public int TareasSinAsignar { get; set; }

    // el texto listo para mostrar (IA o reglas)
    public string Texto { get; set; } = string.Empty;

    // true solo si el texto vino de la IA; false si es fallback determinístico
    public bool GeneradoPorIa { get; set; }

    // Encabezado del parte (IA estructurada). Null si la IA no devolvió JSON utilizable.
    public string? Titular { get; set; }

    // Viñetas del parte (IA estructuradas). Vacías si hubo fallback al texto por reglas.
    public IReadOnlyList<string> Puntos { get; set; } = Array.Empty<string>();

    // memorias Tiky recuperadas para mostrar como chips "Recuerdos de Tiky". Vacía si no hay.
    public IReadOnlyList<MemoriaRecuerdoDto> Memorias { get; set; } = Array.Empty<MemoriaRecuerdoDto>();
}
