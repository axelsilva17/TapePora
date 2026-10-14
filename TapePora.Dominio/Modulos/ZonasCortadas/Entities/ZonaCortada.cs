using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.ZonasCortadas.Entities;

public class ZonaCortada : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
}