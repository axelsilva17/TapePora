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

                // en C# la clave se llama "Id", pero en el script de Axel la columna es "id_reportes"
        mapeo.Property(reporte => reporte.Id).HasColumnName("id_reportes");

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

               // el script de Axel NO tiene columna "ProveedorIa" (usa id_proveedores_ia, otra tabla).
        // Ignore = "esta propiedad existe en C# pero NO es una columna de la base"
        mapeo.Ignore(reporte => reporte.ProveedorIa);

        // el nivel del semáforo: lo guardo como texto ("SePuedePasar", "Precaucion"...)
        // igual que Estado, porque el script lo pide así (NVARCHAR con un CHECK de esos valores)
        mapeo.Property(reporte => reporte.Nivel)
            .HasConversion<string>()
            .HasMaxLength(50);

        // la dirección escrita: hasta 300 letras, como en el script (NVARCHAR(300))
        mapeo.Property(reporte => reporte.Direccion)
            .HasMaxLength(300);

        //reglas de índices
        mapeo.HasIndex(reporte => reporte.Estado);    
    }
}