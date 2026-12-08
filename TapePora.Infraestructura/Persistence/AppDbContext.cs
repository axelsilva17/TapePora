using Microsoft.EntityFrameworkCore;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.Turnos.Entities;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Persistence;

/// <summary>
/// Contexto de EF Core del sistema. El motor (PostgreSQL o SQL Server) se define en la
/// configuración y se aplica al registrar el contexto en el contenedor.
/// </summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> opciones) : base(opciones)
    {
    }

    public DbSet<Reporte> Reportes => Set<Reporte>();

    public DbSet<ZonaCortada> ZonasCortadas => Set<ZonaCortada>();

    public DbSet<Tarea> Tareas => Set<Tarea>();

    public DbSet<Cuadrilla> Cuadrillas => Set<Cuadrilla>();

    public DbSet<TareaEstadoHistorial> TareasEstadoHistorial => Set<TareaEstadoHistorial>();

    public DbSet<Usuario> Usuarios => Set<Usuario>();

    public DbSet<Turno> Turnos => Set<Turno>();

    protected override void OnModelCreating(ModelBuilder modelo)
    {
        base.OnModelCreating(modelo);

        modelo.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    // reglas que valen para TODAS las entidades a la vez (así no lo repito en cada Configuracion...cs)
    protected override void ConfigureConventions(ModelConfigurationBuilder configuracion)
    {
        // todas las fechas (con o sin "?") pasan por el convertidor: se leen marcadas como UTC,
        // así la API las manda con "Z" y el navegador muestra la hora argentina correcta
        configuracion.Properties<DateTime>().HaveConversion<ConvertidorFechaUtc>();
        configuracion.Properties<DateTime?>().HaveConversion<ConvertidorFechaUtc>();
    }
}
