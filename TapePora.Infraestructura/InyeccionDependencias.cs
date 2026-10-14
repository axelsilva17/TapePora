using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TapePora.Aplicacion.Interfaces;
using TapePora.Infraestructura.Ia;
using TapePora.Infraestructura.Persistence;
using TapePora.Infraestructura.Repositorio.Reportes;
using TapePora.Infraestructura.Repositorio.TareasCuadrillas;
using TapePora.Infraestructura.Repositorio.Usuarios;
using TapePora.Infraestructura.Repositorio.ZonasCortadas;

namespace TapePora.Infraestructura;

/// <summary>Registro de dependencias de la capa de infraestructura.</summary>
public static class InyeccionDependencias
{
    private const string ClaveProveedor = "Database:Provider";
    private const string ProveedorPostgres = "Postgres";
    private const string ProveedorSqlServer = "SqlServer";

    public static IServiceCollection AgregarInfraestructura(this IServiceCollection servicios, IConfiguration configuracion)
    {
        servicios.AgregarPersistencia(configuracion);
        servicios.AgregarRepositoriosEnMemoria();
        servicios.AgregarProveedoresVision();

        return servicios;
    }

    /// <summary>Registra el contexto de EF Core con el motor configurado (Postgres por defecto).</summary>
    private static IServiceCollection AgregarPersistencia(this IServiceCollection servicios, IConfiguration configuracion)
    {
        var proveedor = configuracion[ClaveProveedor] ?? ProveedorPostgres;
        var cadenaConexion = configuracion.GetConnectionString("DefaultConnection");

        servicios.AddDbContext<AppDbContext>(opciones =>
        {
            if (string.Equals(proveedor, ProveedorSqlServer, StringComparison.OrdinalIgnoreCase))
                opciones.UseSqlServer(cadenaConexion);
            else
                opciones.UseNpgsql(cadenaConexion);
        });

        return servicios;
    }

    /// <summary>Registra el repositorio falso de cada módulo (singleton, para conservar los datos en memoria).</summary>
    private static IServiceCollection AgregarRepositoriosEnMemoria(this IServiceCollection servicios)
    {
        // La versión EF de cada repositorio queda para más adelante (todavía no implementada).
        servicios.AddSingleton<IRepositorioReportes, RepositorioReportesEnMemoria>();
        servicios.AddSingleton<IRepositorioZonasCortadas, RepositorioZonasCortadasEnMemoria>();
        servicios.AddSingleton<IRepositorioTareas, RepositorioTareasEnMemoria>();
        servicios.AddSingleton<IRepositorioCuadrillas, RepositorioCuadrillasEnMemoria>();
        servicios.AddSingleton<IRepositorioUsuarios, RepositorioUsuariosEnMemoria>();

        return servicios;
    }

    /// <summary>Registra los proveedores de visión y la cadena ordenada. Pendiente de implementación.</summary>
    private static IServiceCollection AgregarProveedoresVision(this IServiceCollection servicios)
    {
        servicios.AddSingleton<IVisionServicio, GeminiVisionService>();
        servicios.AddSingleton<IVisionServicio, GroqVisionService>();
        servicios.AddSingleton<IVisionServicio, MistralVisionService>();

        // La cadena se arma por factory: el contenedor nativo no resuelve IReadOnlyList<T>.
        servicios.AddSingleton<IVisionServicioCadena>(proveedor =>
            new CadenaVisionService(proveedor.GetServices<IVisionServicio>().ToList()));

        return servicios;
    }
}
