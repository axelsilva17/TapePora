using Microsoft.EntityFrameworkCore;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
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

    protected override void OnModelCreating(ModelBuilder modelo)
    {
        base.OnModelCreating(modelo);

        modelo.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
