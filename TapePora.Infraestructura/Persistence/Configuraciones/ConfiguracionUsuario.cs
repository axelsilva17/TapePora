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
        // en C# la clave se llama "Id", pero en el script de Axel la columna es "id_usuarios"
        mapeo.Property(usuario => usuario.Id).HasColumnName("id_usuarios");

        mapeo.Property(usuario => usuario.NombreUsuario)
            .HasColumnName("NombreUsuario")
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

        // columnas NombreCompleto y Activo del script SQL
        mapeo.Property(usuario => usuario.NombreCompleto)
            .HasColumnName("NombreCompleto")
            .HasMaxLength(150);

        mapeo.Property(usuario => usuario.Activo)
            .HasColumnName("Activo")
            .IsRequired();

        // la cuadrilla del usuario: en el script la columna se llama "id_cuadrillas"
        mapeo.Property(usuario => usuario.CuadrillaId)
            .HasColumnName("id_cuadrillas");

        // turno elegido al ingresar (S9): columna nueva (migración AgregarTurnoElegidoUsuario)
        mapeo.Property(usuario => usuario.TurnoElegidoId)
            .HasColumnName("TurnoElegidoId");
    }
}