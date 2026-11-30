namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class CambiarEstadoTareaDto
{
    // texto del enum: Libre, EnCamino o Resuelto
    public string Estado { get; set; } = string.Empty;

    public string? Observacion { get; set; }
}
