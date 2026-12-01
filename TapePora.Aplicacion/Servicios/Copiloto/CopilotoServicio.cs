using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Servicios.Copiloto;

public class CopilotoServicio : ICopilotoServicio
{
    // reglas para decir "son del mismo problema". Las pongo como constantes para cambiarlas fácil
    private const double DistanciaMaximaMetros = 50; // a menos de 50 metros...
    private static readonly TimeSpan TiempoMaximo = TimeSpan.FromHours(2); // ...y con menos de 2 horas de diferencia

    // reuso el servicio de reportes de Axel: ya me devuelve los ReporteDto completos (con número, tarea, etc.)
    private readonly IReportesServicio _reportes;

    // inyección de dependencias, como en el Bloque 2
    public CopilotoServicio(IReportesServicio reportes)
    {
        _reportes = reportes;
    }

    public async Task<IReadOnlyList<GrupoDuplicadosDto>> DetectarDuplicadosAsync(CancellationToken ct = default)
    {
        // 1) traigo todos los reportes y los ordeno del más viejo al más nuevo (OrderBy de LINQ)
        var todos = (await _reportes.ObtenerTodosAsync(ct))
            .OrderBy(r => r.CreatedAt)
            .ToList();

        // acá voy anotando los que ya metí en algún grupo, para no repetirlos.
        // HashSet = como una List, pero sin repetidos y muy rápida para preguntar "¿ya está?"
        var yaAgrupados = new HashSet<Guid>();
        var grupos = new List<GrupoDuplicadosDto>();

        // 2) tomo cada reporte como "el primero" de un posible grupo
        foreach (var primero in todos)
        {
            // si ya está en otro grupo, lo salto
            if (yaAgrupados.Contains(primero.Id))
                continue;

            // busco los OTROS reportes que estén cerca de este en distancia Y en tiempo (Where de LINQ)
            var parecidos = todos
                .Where(otro => otro.Id != primero.Id
                    && !yaAgrupados.Contains(otro.Id)
                    && DistanciaEnMetros(primero.Lat, primero.Lng, otro.Lat, otro.Lng) <= DistanciaMaximaMetros
                    && (otro.CreatedAt - primero.CreatedAt).Duration() <= TiempoMaximo)
                .ToList();

            // si no encontré ninguno parecido, no hay grupo (un reporte solo no es duplicado)
            if (parecidos.Count == 0)
                continue;

            // armo el grupo: el primero + sus parecidos
            var reportesDelGrupo = new List<ReporteDto> { primero };
            reportesDelGrupo.AddRange(parecidos);

            // los anoto como agrupados para no meterlos en otro grupo
            foreach (var reporte in reportesDelGrupo)
                yaAgrupados.Add(reporte.Id);

            grupos.Add(new GrupoDuplicadosDto
            {
                Reportes = reportesDelGrupo,
                Lat = primero.Lat,
                Lng = primero.Lng,
                Desde = reportesDelGrupo.Min(r => r.CreatedAt), // el que llegó primero
                Hasta = reportesDelGrupo.Max(r => r.CreatedAt), // el que llegó último
                Mensaje = $"{reportesDelGrupo.Count} reportes parecen del mismo lugar",
            });
        }

        // 3) devuelvo primero los grupos más grandes (los que más "ruido" le ahorran al COE)
        return grupos.OrderByDescending(g => g.Reportes.Count).ToList();
    }

    // Calcula la distancia en METROS entre dos puntos del mapa (fórmula de Haversine).
    // No alcanza con restar las coordenadas porque la Tierra es redonda: esta fórmula lo tiene en cuenta
    private static double DistanciaEnMetros(double lat1, double lng1, double lat2, double lng2)
    {
        const double RadioTierraMetros = 6_371_000; // radio promedio de la Tierra

        // las funciones de Math trabajan en radianes, así que paso los grados a radianes
        double ARadianes(double grados) => grados * Math.PI / 180;

        var dLat = ARadianes(lat2 - lat1);
        var dLng = ARadianes(lng2 - lng1);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
              + Math.Cos(ARadianes(lat1)) * Math.Cos(ARadianes(lat2))
              * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);

        return RadioTierraMetros * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    }
}