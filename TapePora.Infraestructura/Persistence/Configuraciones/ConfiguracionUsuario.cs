using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Usuarios.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Usuario"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionUsuario : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> mapeo)
    {
        mapeo.ToTable("Usuarios");
        mapeo.HasKey(usuario => usuario.Id);

        mapeo.Property(usuario => usuario.NombreUsuario)
            .HasColumnName("Nombre")
            .IsRequired()
            .HasMaxLength(100);


        mapeo.HasIndex(usuario => usuario.NombreUsuario)
            .IsUnique();

        mapeo.Property(usuario => usuario.ClaveHash)
            .IsRequired()
            .HasMaxLength(256);
        
        mapeo.Property(usuario => usuario.Rol)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);
    }







}
