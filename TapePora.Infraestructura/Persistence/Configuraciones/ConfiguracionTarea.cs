using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="Tarea"/> contra la tabla Tareas del script de la base.</summary>
public class ConfiguracionTarea : IEntityTypeConfiguration<Tarea>
{
    public void Configure(EntityTypeBuilder<Tarea> mapeo)
    {
        mapeo.ToTable("Tareas");
        mapeo.HasKey(tarea => tarea.Id);

        // en C# la clave se llama "Id", pero en el script de Axel la columna es "id_tareas"
        mapeo.Property(tarea => tarea.Id).HasColumnName("id_tareas");

        mapeo.Property(tarea => tarea.Descripcion)
            .HasColumnName("Descripcion")
            .IsRequired()
            .HasMaxLength(500);

        mapeo.Property(tarea => tarea.Instrucciones)
            .HasColumnName("Instrucciones")
            .HasMaxLength(1000);

        // toda tarea nace de un reporte: el script exige id_reportes NOT NULL
        mapeo.Property(tarea => tarea.ReporteId)
            .HasColumnName("id_reportes")
            .IsRequired();

        // FKs escalares, sin navegación (igual que en ConfiguracionReporte)
        mapeo.Property(tarea => tarea.CuadrillaId).HasColumnName("id_cuadrillas");
        mapeo.Property(tarea => tarea.ZonaCortadaId).HasColumnName("id_zonas_cortadas");
        mapeo.Property(tarea => tarea.IdUsuarios).HasColumnName("id_usuarios");

        // el script guarda el estado como texto con un CHECK de los tres valores del enum
        mapeo.Property(tarea => tarea.Estado)
            .HasColumnName("Estado")
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        mapeo.Property(tarea => tarea.AsignadaEn).HasColumnName("AsignadaEn");
        mapeo.Property(tarea => tarea.CreatedAt).HasColumnName("CreatedAt").IsRequired();

        // relaciones 1:N sobre las FK que ya declara el script de la base (sin borrado en cascada)
        mapeo.HasOne(tarea => tarea.Reporte)
            .WithMany(reporte => reporte.Tareas)
            .HasForeignKey(tarea => tarea.ReporteId)
            .OnDelete(DeleteBehavior.Restrict);

        mapeo.HasOne(tarea => tarea.Cuadrilla)
            .WithMany(cuadrilla => cuadrilla.Tareas)
            .HasForeignKey(tarea => tarea.CuadrillaId)
            .OnDelete(DeleteBehavior.Restrict);

        // los mismos índices que declara el script para Tareas
        mapeo.HasIndex(tarea => tarea.Estado);
        mapeo.HasIndex(tarea => tarea.CuadrillaId);
        mapeo.HasIndex(tarea => tarea.ReporteId);
        mapeo.HasIndex(tarea => tarea.ZonaCortadaId);
        mapeo.HasIndex(tarea => tarea.IdUsuarios);
    }
}
