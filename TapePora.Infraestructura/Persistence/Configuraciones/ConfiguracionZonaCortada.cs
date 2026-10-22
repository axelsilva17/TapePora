using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="ZonaCortada"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionZonaCortada : IEntityTypeConfiguration<ZonaCortada>
{
    public void Configure(EntityTypeBuilder<ZonaCortada> mapeo)
    {
        mapeo.ToTable("ZonasCortadas");
        mapeo.HasKey(zona => zona.Id);

        mapeo.Property(zona => zona.Descripcion)
            .IsRequired()
            .HasMaxLength(500);
    }
}
