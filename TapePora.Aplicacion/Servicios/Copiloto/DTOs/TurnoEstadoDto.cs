namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Estado de turnos para el paso de login del COE (S9): opciones activas, turno del reloj
// (UTC-3) y el último turno que el usuario eligió.
public class TurnoEstadoDto
{
    public IReadOnlyList<TurnoOpcionDto> Turnos { get; set; } = Array.Empty<TurnoOpcionDto>();
    public Guid? TurnoActualId { get; set; }
    public Guid? TurnoElegidoId { get; set; }
}

public class TurnoOpcionDto
{
    public Guid Id { get; set; }
    public string Nombre { get; set; } = string.Empty;

    // "07:00" / "15:00" — string a propósito: la UI sólo muestra el horario.
    public string HoraInicio { get; set; } = string.Empty;
    public string HoraFin { get; set; } = string.Empty;
}

// Body de PUT /api/copiloto/turno.
public record GuardarTurnoDto(Guid TurnoId);
