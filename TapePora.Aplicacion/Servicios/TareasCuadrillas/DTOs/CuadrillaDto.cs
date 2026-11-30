namespace TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

public class CuadrillaDto
{
    public Guid Id { get; set; }

    public string Nombre { get; set; } = string.Empty;

    public bool Activa { get; set; }
}
