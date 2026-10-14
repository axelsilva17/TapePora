namespace TapePoraApp.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class TareaDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
}