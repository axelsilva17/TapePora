using System.Text.Json;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Servicios.Copiloto;

public class CopilotoServicio : ICopilotoServicio
{
    // reglas para decir "son del mismo problema". Las pongo como constantes para cambiarlas fácil
    private const double DistanciaMaximaMetros = 50; // a menos de 50 metros...
    private static readonly TimeSpan TiempoMaximo = TimeSpan.FromHours(2); // ...y con menos de 2 horas de diferencia
    private const string NivelCritico = "NoSePuedePasar";

    private readonly IReportesServicio _reportes;
    private readonly IOpenRouterServicio _openRouter;

    public CopilotoServicio(IReportesServicio reportes, IOpenRouterServicio openRouter)
    {
        _reportes = reportes;
        _openRouter = openRouter;
    }

    public async Task<IReadOnlyList<GrupoDuplicadosDto>> DetectarDuplicadosAsync(CancellationToken ct = default)
    {
        // 1) traigo todos los reportes y los ordeno del más viejo al más nuevo
        var todos = (await _reportes.ObtenerTodosAsync(ct))
            .OrderBy(r => r.CreatedAt)
            .ToList();

        var yaAgrupados = new HashSet<Guid>();
        var grupos = new List<GrupoDuplicadosDto>();

        foreach (var primero in todos)
        {
            if (yaAgrupados.Contains(primero.Id))
                continue;

            var parecidos = todos
                .Where(otro => otro.Id != primero.Id
                    && !yaAgrupados.Contains(otro.Id)
                    && DistanciaEnMetros(primero.Lat, primero.Lng, otro.Lat, otro.Lng) <= DistanciaMaximaMetros
                    && (otro.CreatedAt - primero.CreatedAt).Duration() <= TiempoMaximo)
                .ToList();

            if (parecidos.Count == 0)
                continue;

            var reportesDelGrupo = new List<ReporteDto> { primero };
            reportesDelGrupo.AddRange(parecidos);

            foreach (var reporte in reportesDelGrupo)
                yaAgrupados.Add(reporte.Id);

            grupos.Add(new GrupoDuplicadosDto
            {
                Reportes = reportesDelGrupo,
                Lat = primero.Lat,
                Lng = primero.Lng,
                Desde = reportesDelGrupo.Min(r => r.CreatedAt),
                Hasta = reportesDelGrupo.Max(r => r.CreatedAt),
                Mensaje = $"{reportesDelGrupo.Count} reportes parecen del mismo lugar",
            });
        }

        return grupos.OrderByDescending(g => g.Reportes.Count).ToList();
    }

    public async Task<IReadOnlyList<ZonaCortadaSugeridaDto>> SugerirZonaCortadaAsync(CancellationToken ct = default)
    {
        var grupos = await DetectarDuplicadosAsync(ct);
        var sugerencias = new List<ZonaCortadaSugeridaDto>();

        foreach (var grupo in grupos)
        {
            var hayCriticos = grupo.Reportes.Any(r => string.Equals(r.Nivel, NivelCritico, StringComparison.OrdinalIgnoreCase));
            var sinZona = grupo.Reportes.Any(r => r.ZonaCortadaId is null);
            if (!hayCriticos || !sinZona)
                continue;

            var sugerencia = new ZonaCortadaSugeridaDto
            {
                Lat = grupo.Lat,
                Lng = grupo.Lng,
                Direccion = grupo.Reportes.Select(r => r.Direccion).FirstOrDefault(d => !string.IsNullOrWhiteSpace(d)),
                ReporteIds = grupo.Reportes.Select(r => r.Id).ToList(),
                Descripcion = grupo.Reportes.Select(r => r.Descripcion).FirstOrDefault(d => !string.IsNullOrWhiteSpace(d))?.Trim()
                    ?? "Zona cortada sugerida por copiloto",
                Mensaje = $"{grupo.Reportes.Count} reportes graves en una misma zona. ¿Crear zona cortada oficial?",
            };

            sugerencia.Descripcion = await MejorarDescripcionZonaAsync(grupo, sugerencia.Descripcion, ct);
            sugerencias.Add(sugerencia);
        }

        return sugerencias;
    }

    public async Task<BorradorTareaDto> ArmarBorradorTareaAsync(Guid reporteId, CancellationToken ct = default)
    {
        var reporte = await _reportes.ObtenerPorIdAsync(reporteId, ct);
        if (reporte is null)
            throw new KeyNotFoundException("No existe el reporte indicado.");

        var fallback = new BorradorTareaDto
        {
            Titulo = string.IsNullOrWhiteSpace(reporte.Descripcion)
                ? "Revisar zona afectada"
                : reporte.Descripcion.Trim(),
            Instrucciones = "Revisar el sitio, validar seguridad, actuar según el protocolo y registrar evidencia.",
            Prioridad = string.Equals(reporte.Nivel, NivelCritico, StringComparison.OrdinalIgnoreCase) ? "Alta" : "Normal",
            Mensaje = "Borrador sugerido; revisar antes de asignar.",
        };

        const string sistema =
            "Sos copiloto operativo de un COE ante inundaciones. " +
            "Devolvé SOLO JSON válido con claves: titulo, instrucciones, prioridad. " +
            "Prioridad debe ser Baja, Normal o Alta. No inventes datos que no estén en el reporte.";

        var usuario =
            "Armá un borrador de tarea para la cuadrilla usando la descripción y, si hay imagen, la foto. " +
            $"Reporte: {JsonSerializer.Serialize(new { reporte.Descripcion, reporte.Nivel, reporte.Direccion, reporte.FotoUrl })}";

        var json = await _openRouter.GenerarAsync(
            sistema,
            usuario,
            imagenUrl: reporte.FotoUrl,
            json: true,
            modelo: null,
            ct);

        if (string.IsNullOrWhiteSpace(json))
            return fallback;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerJson(json));
            var root = doc.RootElement;
            return new BorradorTareaDto
            {
                Titulo = ObtenerString(root, "titulo", "Titulo") ?? fallback.Titulo,
                Instrucciones = ObtenerString(root, "instrucciones", "Instrucciones") ?? fallback.Instrucciones,
                Prioridad = NormalizarPrioridad(ObtenerString(root, "prioridad", "Prioridad"), fallback.Prioridad),
                Mensaje = fallback.Mensaje,
            };
        }
        catch
        {
            return fallback;
        }
    }

    public async Task<ResumenSituacionDto> ResumirSituacionAsync(int minutos = 60, string? zona = null, CancellationToken ct = default)
    {
        minutos = Math.Clamp(minutos, 5, 1440);
        var hasta = DateTime.UtcNow;
        var desde = hasta.AddMinutes(-minutos);

        var todos = await _reportes.ObtenerTodosAsync(ct);
        var recientes = todos
            .Where(r => r.CreatedAt >= desde && r.CreatedAt <= hasta)
            .Where(r => string.IsNullOrWhiteSpace(zona)
                || (r.Direccion?.Contains(zona, StringComparison.OrdinalIgnoreCase) ?? false)
                || r.Descripcion.Contains(zona, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(r => r.CreatedAt)
            .ToList();

        var criticos = recientes.Count(r => string.Equals(r.Nivel, NivelCritico, StringComparison.OrdinalIgnoreCase));

        var resultado = new ResumenSituacionDto
        {
            Total = recientes.Count,
            Criticos = criticos,
            UltimaHora = recientes.Count(r => r.CreatedAt >= hasta.AddHours(-1)),
            Desde = desde,
            Hasta = hasta,
            Texto = $"En los últimos {minutos} minutos entraron {recientes.Count} reportes, {criticos} críticos.",
        };

        const string sistema =
            "Sos copiloto operativo de un COE. Resumí en español claro, una sola oración, sin inventar datos. " +
            "No tomes decisiones; solo informá.";

        var usuario = JsonSerializer.Serialize(new
        {
            minutos,
            zona,
            total = resultado.Total,
            criticos = resultado.Criticos,
            reportes = recientes.Take(20).Select(r => new
            {
                r.Descripcion,
                r.Nivel,
                r.Direccion,
                r.CreatedAt,
                r.TareaEstado,
                r.ZonaCortadaId,
            }),
        });

        var texto = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: false, modelo: null, ct);
        if (!string.IsNullOrWhiteSpace(texto))
            resultado.Texto = texto.Trim();

        return resultado;
    }

    private async Task<string> MejorarDescripcionZonaAsync(GrupoDuplicadosDto grupo, string fallback, CancellationToken ct)
    {
        const string sistema =
            "Sos copiloto de COE. Devolvé SOLO JSON válido {\"descripcion\":\"...\"}. " +
            "No inventes; usá los reportes. Sugerí una descripción corta de zona cortada oficial.";

        var usuario = JsonSerializer.Serialize(new
        {
            reportes = grupo.Reportes.Select(r => new { r.Descripcion, r.Nivel, r.Direccion, r.CreatedAt }),
        });

        var json = await _openRouter.GenerarAsync(sistema, usuario, json: true, ct: ct);
        if (string.IsNullOrWhiteSpace(json))
            return fallback;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerJson(json));
            return ObtenerString(doc.RootElement, "descripcion", "Descripcion") ?? fallback;
        }
        catch
        {
            return fallback;
        }
    }

    private static string ExtraerJson(string texto)
    {
        var inicio = texto.IndexOf('{');
        var fin = texto.LastIndexOf('}');
        return inicio >= 0 && fin > inicio ? texto[inicio..(fin + 1)] : texto;
    }

    private static string? ObtenerString(JsonElement root, string nombre, string alternativo)
    {
        if (root.TryGetProperty(nombre, out var valor) && valor.ValueKind == JsonValueKind.String)
            return string.IsNullOrWhiteSpace(valor.GetString()) ? null : valor.GetString()!.Trim();

        if (root.TryGetProperty(alternativo, out var alt) && alt.ValueKind == JsonValueKind.String)
            return string.IsNullOrWhiteSpace(alt.GetString()) ? null : alt.GetString()!.Trim();

        return null;
    }

    private static string NormalizarPrioridad(string? prioridad, string fallback)
    {
        return prioridad?.Trim() switch
        {
            "Baja" => "Baja",
            "Normal" => "Normal",
            "Alta" => "Alta",
            "baja" => "Baja",
            "normal" => "Normal",
            "alta" => "Alta",
            _ => fallback,
        };
    }

    // Calcula la distancia en METROS entre dos puntos del mapa (fórmula de Haversine).
    private static double DistanciaEnMetros(double lat1, double lng1, double lat2, double lng2)
    {
        const double RadioTierraMetros = 6_371_000;

        double ARadianes(double grados) => grados * Math.PI / 180;

        var dLat = ARadianes(lat2 - lat1);
        var dLng = ARadianes(lng2 - lng1);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
              + Math.Cos(ARadianes(lat1)) * Math.Cos(ARadianes(lat2))
              * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);

        return RadioTierraMetros * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    }
}
