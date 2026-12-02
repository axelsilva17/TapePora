using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="ZonaCortada"/> contra la tabla ZonasCortadas del script de la base.</summary>
public class ConfiguracionZonaCortada : IEntityTypeConfiguration<ZonaCortada>
{
    public void Configure(EntityTypeBuilder<ZonaCortada> mapeo)
    {
        mapeo.ToTable("ZonasCortadas");
        mapeo.HasKey(zona => zona.Id);

        // en C# la clave se llama "Id", pero en el script la columna es "id_zonas_cortadas"
        mapeo.Property(zona => zona.Id).HasColumnName("id_zonas_cortadas");

        mapeo.Property(zona => zona.Descripcion)
            .HasColumnName("Descripcion")
            .IsRequired()
            .HasMaxLength(500);

        mapeo.Property(zona => zona.Direccion)
            .HasColumnName("Direccion")
            .HasMaxLength(300);

        // el script exige coordenadas NOT NULL y con CHECK de rango
        mapeo.Property(zona => zona.Lat)
            .HasColumnName("Lat")
            .IsRequired();

        mapeo.Property(zona => zona.Lng)
            .HasColumnName("Lng")
            .IsRequired();

        // el script guarda el estado como texto con un CHECK de Vigente/Levantado
        mapeo.Property(zona => zona.Estado)
            .HasColumnName("Estado")
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        mapeo.Property(zona => zona.IdUsuarios)
            .HasColumnName("id_usuarios")
            .IsRequired();

        mapeo.Property(zona => zona.IdUsuariosLevantadoPor)
            .HasColumnName("id_usuarios_levantado_por");

        mapeo.Property(zona => zona.LevantadoEn)
            .HasColumnName("LevantadoEn");

        mapeo.Property(zona => zona.CreatedAt)
            .HasColumnName("CreatedAt")
            .IsRequired();

        // los mismos índices que declara el script para ZonasCortadas
        mapeo.HasIndex(zona => zona.Estado);
        mapeo.HasIndex(zona => zona.CreatedAt).IsDescending();
        mapeo.HasIndex(zona => zona.IdUsuarios);
        mapeo.HasIndex(zona => zona.IdUsuariosLevantadoPor);
    }
}
