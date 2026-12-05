namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Envoltura de GET /api/copiloto/prioridades-turno: lista por reglas SIN reordenar + estado de memoria Tiky.
public class PrioridadesTurnoRespuesta
{
    // Prioridades ordenadas por reglas; la IA solo redacta `Motivo`, no reordena ni filtra. Vacía si no hay.
    public IReadOnlyList<PrioridadTurnoDto> Prioridades { get; set; } = Array.Empty<PrioridadTurnoDto>();

    // true si `mem_search` recuperó al menos una memoria Tiky para recall (memoriaCount > 0). Fallback sin memoria: false.
    public bool MemoriaUsada { get; set; }

    // Cantidad de memorias Tiky recuperadas por mem_search para recall en ObtenerPrioridadesTurnoAsync. Fallback sin memoria: 0.
    public int MemoriaCount { get; set; }
}
