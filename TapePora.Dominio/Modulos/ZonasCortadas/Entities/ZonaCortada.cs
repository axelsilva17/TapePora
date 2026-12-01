using TapePora.Dominio.Modulos.ZonasCortadas.Enums;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.ZonasCortadas.Entities;

public class ZonaCortada : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public EstadoZonaCortada Estado { get; set; } = EstadoZonaCortada.Vigente;

    // creador de la zona: el script lo exige NOT NULL
    public Guid IdUsuarios { get; set; }

    // quién la levantó y cuándo; quedan NULL mientras la zona sigue vigente
    public Guid? IdUsuariosLevantadoPor { get; set; }
    public DateTime? LevantadoEn { get; set; }
}