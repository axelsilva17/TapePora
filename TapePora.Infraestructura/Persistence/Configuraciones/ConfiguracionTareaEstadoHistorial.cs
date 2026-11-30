using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="TareaEstadoHistorial"/> contra la tabla append-only del script.</summary>
public class ConfiguracionTareaEstadoHistorial : IEntityTypeConfiguration<TareaEstadoHistorial>
{
    public void Configure(EntityTypeBuilder<TareaEstadoHistorial> mapeo)
    {
        mapeo.ToTable("TareasEstadoHistorial");
        mapeo.HasKey(registro => registro.Id);

        // en C# la clave se llama "Id", pero en el script es "id_tareas_estado_historial"
        mapeo.Property(registro => registro.Id).HasColumnName("id_tareas_estado_historial");

        // FKs escalares, sin navegación (igual que en el resto del módulo)
        mapeo.Property(registro => registro.TareaId).HasColumnName("id_tareas").IsRequired();
        mapeo.Property(registro => registro.IdUsuarios).HasColumnName("id_usuarios").IsRequired();

        mapeo.Property(registro => registro.EstadoAnterior).HasColumnName("EstadoAnterior").HasMaxLength(50);
        mapeo.Property(registro => registro.EstadoNuevo).HasColumnName("EstadoNuevo").IsRequired().HasMaxLength(50);
        mapeo.Property(registro => registro.CambiadoEn).HasColumnName("CambiadoEn").IsRequired();
        mapeo.Property(registro => registro.Observacion).HasColumnName("Observacion").HasMaxLength(500);

        // índices del script: búsqueda por tarea ordenada por fecha y por usuario
        mapeo.HasIndex(registro => new { registro.TareaId, registro.CambiadoEn });
        mapeo.HasIndex(registro => registro.IdUsuarios);
    }
}
