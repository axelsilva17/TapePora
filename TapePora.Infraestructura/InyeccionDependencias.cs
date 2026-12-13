using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios;
using TapePora.Infraestructura.Consultas;
using TapePora.Infraestructura.Ia;
using TapePora.Infraestructura.Mapa;
using TapePora.Infraestructura.Persistencia;
using TapePora.Infraestructura.Persistence;
using TapePora.Infraestructura.Repositorio.Reportes;
using TapePora.Infraestructura.Repositorio.TareasCuadrillas;
using TapePora.Infraestructura.Repositorio.Turnos;
using TapePora.Infraestructura.Repositorio.Usuarios;
using TapePora.Infraestructura.Repositorio.ZonasCortadas;
using TapePora.Infraestructura.Seguridad;
using TapePora.Infraestructura.Semillas;

namespace TapePora.Infraestructura;

/// <summary>Registro de dependencias de la capa de infraestructura.</summary>
public static class InyeccionDependencias
{
    private const string ClaveProveedor = "Database:Provider";
    private const string ProveedorPostgres = "Postgres";
    private const string ProveedorSqlServer = "SqlServer";

    public static IServiceCollection AgregarInfraestructura(this IServiceCollection servicios, IConfiguration configuracion)
    {
        servicios.AddHttpClient("OpenRouter");
        servicios.AgregarPersistencia(configuracion);
        servicios.AgregarRepositoriosEnMemoria();
        servicios.AddSingleton<IOpenRouterServicio, OpenRouterServicio>();

        // OrdenVisita: tabla cruda separada del contexto EF principal.
        servicios.AddScoped<IOrdenVisitaStore, OrdenVisitaStore>();
        servicios.AddScoped<IOrdenVisitaServicio, OrdenVisitaServicio>();

        // Tiky memoria: SQLite separado (tiky-memory.db), SQL crudo, NO EF, NO DB principal, NO migraciones.
        servicios.AddSingleton<ITikyMemoriaStore, TikyMemoriaStore>();
        servicios.AddScoped<ITikyMemoriaServicio, TikyMemoriaServicio>();

        // cuadras de las zonas cortadas: le pregunta las calles a OpenStreetMap (Overpass).
        // Le pongo un "User-Agent" (quién soy) porque Overpass lo pide a las apps que lo usan
        servicios.AddHttpClient("Overpass", cliente =>
            cliente.DefaultRequestHeaders.UserAgent.ParseAdd("TapePora/1.0 (proyecto educativo)"));
        // Singleton porque guarda en memoria las cuadras ya buscadas (y no depende de nada por pedido)
        servicios.AddSingleton<ICuadrasServicio, CuadrasOverpassServicio>();

        return servicios;
    }

    /// <summary>Registra el contexto de EF Core con el motor configurado (Postgres por defecto).</summary>
    private static IServiceCollection AgregarPersistencia(this IServiceCollection servicios, IConfiguration configuracion)
    {
        var proveedor = configuracion[ClaveProveedor] ?? ProveedorPostgres;
        var cadenaConexion = configuracion.GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(cadenaConexion))
            throw new InvalidOperationException(
                "Falta la cadena de conexión (ConnectionStrings:DefaultConnection). " +
                "Configurala con User Secrets en local o con la variable de entorno ConnectionStrings__DefaultConnection en el deploy.");

        servicios.AddDbContext<AppDbContext>(opciones =>
        {
            if (string.Equals(proveedor, ProveedorSqlServer, StringComparison.OrdinalIgnoreCase))
                opciones.UseSqlServer(cadenaConexion);
            else
                opciones.UseNpgsql(cadenaConexion);
        });

        return servicios;
    }

    /// <summary>Registra los repositorios de EF Core y los repositorios en memoria que aún no tienen persistencia.</summary>
    private static IServiceCollection AgregarRepositoriosEnMemoria(this IServiceCollection servicios)
    {
        servicios.AddScoped<IRepositorioReportes, RepositorioReportes>();
        servicios.AddScoped<IRepositorioUsuarios, RepositorioUsuarios>();
        servicios.AddScoped<IRepositorioZonasCortadas, RepositorioZonasCortadas>();
        servicios.AddScoped<IRepositorioTareas, RepositorioTareas>();
        servicios.AddScoped<IRepositorioCuadrillas, RepositorioCuadrillas>();
        servicios.AddScoped<IRepositorioTareasEstadoHistorial, RepositorioTareasEstadoHistorial>();
        servicios.AddScoped<IRepositorioTurnos, RepositorioTurnos>();

        // lado de lectura de los paneles en vivo: proyecciones y agregados, sin repositorios de escritura
        servicios.AddScoped<IConsultasPanel, ConsultasPanel>();
        servicios.AddScoped<IServicioClaves, ServicioClaves>();
        servicios.AddScoped<IServicioSemilla, ServicioSemilla>();

        return servicios;
    }

}
