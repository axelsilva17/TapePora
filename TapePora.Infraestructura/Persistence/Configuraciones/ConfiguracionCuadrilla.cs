using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="Cuadrilla"/> contra la tabla Cuadrillas del script de la base.</summary>
public class ConfiguracionCuadrilla : IEntityTypeConfiguration<Cuadrilla>
{
    public void Configure(EntityTypeBuilder<Cuadrilla> mapeo)
    {
        mapeo.ToTable("Cuadrillas");
        mapeo.HasKey(cuadrilla => cuadrilla.Id);

        // en C# la clave se llama "Id", pero en el script de Axel la columna es "id_cuadrillas"
        mapeo.Property(cuadrilla => cuadrilla.Id).HasColumnName("id_cuadrillas");

        // responsable: escalar, sin navegación a Usuarios
        mapeo.Property(cuadrilla => cuadrilla.IdUsuarios).HasColumnName("id_usuarios");

        mapeo.Property(cuadrilla => cuadrilla.Nombre)
            .HasColumnName("Nombre")
            .IsRequired()
            .HasMaxLength(100);

        mapeo.Property(cuadrilla => cuadrilla.Activa)
            .HasColumnName("Activa")
            .IsRequired();

        mapeo.Property(cuadrilla => cuadrilla.CreatedAt).HasColumnName("CreatedAt").IsRequired();

        // el script declara UQ_Cuadrillas_Nombre
        mapeo.HasIndex(cuadrilla => cuadrilla.Nombre).IsUnique();
        mapeo.HasIndex(cuadrilla => cuadrilla.IdUsuarios);
    }
}
