using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Cuadrilla"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionCuadrilla : IEntityTypeConfiguration<Cuadrilla>
{
    public void Configure(EntityTypeBuilder<Cuadrilla> mapeo)
    {
        mapeo.ToTable("Cuadrillas");
        mapeo.HasKey(cuadrilla => cuadrilla.Id);
            // en C# la clave se llama "Id", pero en el script de Axel la columna es "id_cuadrillas"
        mapeo.Property(cuadrilla => cuadrilla.Id).HasColumnName("id_cuadrillas");
        mapeo.Property(cuadrilla => cuadrilla.Nombre)
            .IsRequired()
            .HasMaxLength(100);
    }
}
