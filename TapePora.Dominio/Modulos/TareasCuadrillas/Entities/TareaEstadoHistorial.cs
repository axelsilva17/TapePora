namespace TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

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
