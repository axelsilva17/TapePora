namespace TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

public class ZonaCortadaDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public string Estado { get; set; } = string.Empty;

    public Guid IdUsuarios { get; set; }
    public string? CreadorNombreUsuario { get; set; }

    public Guid? IdUsuariosLevantadoPor { get; set; }
    public string? LevantadoPorNombreUsuario { get; set; }
    public DateTime? LevantadoEn { get; set; }

    public DateTime CreatedAt { get; set; }
}
