using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Tarea"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionTarea : IEntityTypeConfiguration<Tarea>
{
    public void Configure(EntityTypeBuilder<Tarea> mapeo)
    {
        mapeo.ToTable("Tareas");
        mapeo.HasKey(tarea => tarea.Id);
    }
}
