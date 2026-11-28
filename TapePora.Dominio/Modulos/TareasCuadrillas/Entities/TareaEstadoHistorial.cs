namespace TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

/// <summary>
/// Registro append-only de cambios de estado. No hereda <c>BaseEntity</c> porque
/// la tabla del script no tiene columna CreatedAt: la fecha es CambiadoEn.
/// </summary>
public class TareaEstadoHistorial
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid TareaId { get; set; }

    // NULL = creación de la tarea
    public string? EstadoAnterior { get; set; }

    public string EstadoNuevo { get; set; } = string.Empty;

    public Guid IdUsuarios { get; set; }

    public DateTime CambiadoEn { get; set; } = DateTime.UtcNow;

    public string? Observacion { get; set; }
}
