using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Reporte"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionReporte : IEntityTypeConfiguration<Reporte>
{
    public void Configure(EntityTypeBuilder<Reporte> mapeo)
    {   
        //nombre de la tabla y clave primaria
        mapeo.ToTable("Reportes");
        mapeo.HasKey(reporte => reporte.Id);

        //reglas de columnas
        mapeo.Property(reporte => reporte.Descripcion)
            .HasColumnName("Descripcion")
            .IsRequired()
            .HasMaxLength(500);
        
        mapeo.Property(reporte => reporte.FotoUrl)
            .HasMaxLength(1000);

        mapeo.Property(reporte => reporte.Estado)
            .HasConversion<string>()
            .HasMaxLength(50);

        mapeo.Property(reporte => reporte.ProveedorIa)
            .HasMaxLength(100);
        //reglas de índices
        mapeo.HasIndex(reporte => reporte.Estado);    
    }
}