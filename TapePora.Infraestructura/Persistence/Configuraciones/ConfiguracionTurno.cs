using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Turnos.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo de <see cref="Turno"/> contra la tabla Turnos (creada por la migración AgregarTurno).</summary>
public class ConfiguracionTurno : IEntityTypeConfiguration<Turno>
{
    public void Configure(EntityTypeBuilder<Turno> mapeo)
    {
        mapeo.ToTable("Turnos");
        mapeo.HasKey(turno => turno.Id);

        mapeo.Property(turno => turno.Nombre)
            .HasColumnName("Nombre")
            .IsRequired()
            .HasMaxLength(50);

        // TimeSpan mapea a time de SQL Server
        mapeo.Property(turno => turno.HoraInicio).HasColumnName("HoraInicio").IsRequired();
        mapeo.Property(turno => turno.HoraFin).HasColumnName("HoraFin").IsRequired();

        mapeo.Property(turno => turno.Activo).HasColumnName("Activo").IsRequired();
        mapeo.Property(turno => turno.UltimoAprendizajeEnUtc).HasColumnName("UltimoAprendizajeEnUtc");
        mapeo.Property(turno => turno.CreatedAt).HasColumnName("CreatedAt").IsRequired();

        // dos turnos no pueden llamarse igual
        mapeo.HasIndex(turno => turno.Nombre).IsUnique();
    }
}
