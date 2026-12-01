using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Reportes.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="Reporte"/> contra la tabla Reportes del script de la base.</summary>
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

        // el script pide Lat y Lng NOT NULL (no hay reporte sin punto en el mapa)
        mapeo.Property(reporte => reporte.Lat)
            .HasColumnName("Lat")
            .IsRequired();

        mapeo.Property(reporte => reporte.Lng)
            .HasColumnName("Lng")
            .IsRequired();

        // quién lo clasificó y cuándo: columnas escalares, sin navegación a ProveedoresIa
        mapeo.Property(reporte => reporte.IdProveedoresIa)
            .HasColumnName("id_proveedores_ia");

        mapeo.Property(reporte => reporte.ClasificadoEn)
            .HasColumnName("ClasificadoEn");

        mapeo.Property(reporte => reporte.UltimoIntentoEn)
            .HasColumnName("UltimoIntentoEn");

        // autor del reporte: escalar, sin navegación a Usuarios
        mapeo.Property(reporte => reporte.IdUsuarios)
            .HasColumnName("id_usuarios");

        // zona oficial asociada: la FK se agregó con ALTER TABLE en el script
        mapeo.Property(reporte => reporte.ZonaCortadaId)
            .HasColumnName("id_zonas_cortadas");

        // el nivel del semáforo: lo guardo como texto ("SePuedePasar", "Precaucion"...)
        // igual que Estado, porque el script lo pide así (NVARCHAR con un CHECK de esos valores)
        mapeo.Property(reporte => reporte.Nivel)
            .HasConversion<string>()
            .HasMaxLength(50);

        // la dirección escrita: hasta 300 letras, como en el script (NVARCHAR(300))
        mapeo.Property(reporte => reporte.Direccion)
            .HasMaxLength(300);

        //reglas de índices: los mismos que declara el script para Reportes
        mapeo.HasIndex(reporte => reporte.Estado);
        mapeo.HasIndex(reporte => reporte.Nivel);
        mapeo.HasIndex(reporte => reporte.CreatedAt).IsDescending();
        mapeo.HasIndex(reporte => reporte.IdUsuarios);
        mapeo.HasIndex(reporte => reporte.IdProveedoresIa);
        mapeo.HasIndex(reporte => reporte.ZonaCortadaId);
    }
}
