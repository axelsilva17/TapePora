using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Mapa;

// Las zonas cortadas que ya existen (incluidas las dos de la semilla) se crearon antes de que
// el backend guardara la cuadra. Al arrancar, este servicio las busca en OpenStreetMap en
// SEGUNDO PLANO y guarda la geometría: nadie tiene que tocar la base a mano ni esperar en una
// pantalla. Corre una sola vez por arranque y no bloquea el inicio de la API.
public class RellenoCuadrasServicio : BackgroundService
{
    // si Overpass no contesta varias veces seguidas, dejo el resto para el próximo arranque
    private const int FallosSeguidosMaximos = 3;

    private readonly IServiceScopeFactory _ambitos;
    private readonly ILogger<RellenoCuadrasServicio> _logger;

    public RellenoCuadrasServicio(IServiceScopeFactory ambitos, ILogger<RellenoCuadrasServicio> logger)
    {
        _ambitos = ambitos;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken detencion)
    {
        try
        {
            // los repositorios son "scoped" (duran un pedido): me armo un ámbito propio para
            // poder usarlos desde un servicio de fondo, que vive mientras vive la API
            using var ambito = _ambitos.CreateScope();
            var zonas = ambito.ServiceProvider.GetRequiredService<IRepositorioZonasCortadas>();
            var cuadras = ambito.ServiceProvider.GetRequiredService<ICuadrasServicio>();

            var pendientes = (await zonas.ObtenerVigentesAsync(detencion))
                .Where(SinGeometria)
                .ToList();

            if (pendientes.Count == 0)
                return;

            _logger.LogInformation(
                "Rellenando la cuadra de {Cantidad} zona(s) cortada(s) sin geometría",
                pendientes.Count);

            var fallosSeguidos = 0;
            foreach (var zona in pendientes)
            {
                detencion.ThrowIfCancellationRequested();

                var cuadra = await cuadras.ObtenerCuadraAsync(zona.Lat, zona.Lng, detencion);

                if (cuadra is null || cuadra.Puntos.Count < 2)
                {
                    fallosSeguidos++;

                    if (fallosSeguidos >= FallosSeguidosMaximos)
                    {
                        _logger.LogWarning(
                            "Overpass no respondió {Fallos} veces seguidas; dejo las zonas que faltan para el próximo arranque",
                            fallosSeguidos);
                        return;
                    }

                    continue;
                }

                fallosSeguidos = 0;
                zona.NombreCalle = cuadra.Calle;
                zona.Puntos = cuadra.Puntos;
                await zonas.ActualizarAsync(zona, detencion);
            }
        }
        catch (OperationCanceledException) when (detencion.IsCancellationRequested)
        {
            // la API se está apagando: no hay nada que rellenar
        }
        catch (Exception ex)
        {
            // rellenar la geometría es una mejora: si falla, la API sigue funcionando igual
            _logger.LogWarning(ex, "No se pudo rellenar la cuadra de las zonas cortadas");
        }
    }

    // una zona tiene geometría cuando tiene al menos dos puntos para dibujar la línea
    private static bool SinGeometria(ZonaCortada zona)
        => zona.Puntos is null || zona.Puntos.Count < 2;
}
