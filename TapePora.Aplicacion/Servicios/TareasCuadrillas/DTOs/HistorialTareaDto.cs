namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class HistorialTareaDto
{
    public Guid Id { get; set; }

    // NULL = creación de la tarea
    public string? EstadoAnterior { get; set; }

    public string EstadoNuevo { get; set; } = string.Empty;

    public Guid IdUsuarios { get; set; }

    public DateTime CambiadoEn { get; set; }

    public string? Observacion { get; set; }
}
