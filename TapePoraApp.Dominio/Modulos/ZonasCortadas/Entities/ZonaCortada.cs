using TapePoraApp.Dominio.Shared;

namespace TapePoraApp.Dominio.Modulos.ZonasCortadas.Entities;

public class ZonaCortada : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
}