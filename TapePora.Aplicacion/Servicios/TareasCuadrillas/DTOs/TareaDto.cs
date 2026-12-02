namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class TareaDto
{
    public Guid Id { get; set; }

    public Guid ReporteId { get; set; }

    // número del reporte según orden de llegada (1 = primero)
    public int? ReporteNumero { get; set; }

    public string ReporteEstado { get; set; } = string.Empty;

    public string Descripcion { get; set; } = string.Empty;

    public string? Instrucciones { get; set; }

    public Guid? CuadrillaId { get; set; }

    public string? CuadrillaNombre { get; set; }

    // Zona oficial asociada, si el COE ya confirmó el corte.
    public Guid? ZonaCortadaId { get; set; }

    public string Estado { get; set; } = string.Empty;

    // quién asignó la tarea, no el integrante que la trabaja
    public Guid? IdUsuarios { get; set; }

    public DateTime? AsignadaEn { get; set; }

    public DateTime CreatedAt { get; set; }

    // vacío en listados; se completa en el detalle y en el historial
    public IReadOnlyList<HistorialTareaDto> Historial { get; set; } = Array.Empty<HistorialTareaDto>();
}
