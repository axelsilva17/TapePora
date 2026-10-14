using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Reporte"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionReporte : IEntityTypeConfiguration<Reporte>
{
    public void Configure(EntityTypeBuilder<Reporte> mapeo)
    {
        mapeo.ToTable("Reportes");
        mapeo.HasKey(reporte => reporte.Id);
    }
}
