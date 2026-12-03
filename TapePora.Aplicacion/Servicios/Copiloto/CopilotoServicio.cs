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
    private const string NivelSinClasificar = "SinClasificar";
    // en TareaDto.Estado el único estado cerrado es "Resuelto"; el resto cuenta como abierta
    private const string EstadoTareaResuelta = "Resuelto";

    private readonly IReportesServicio _reportes;
    private readonly IOpenRouterServicio _openRouter;
    private readonly IZonasServicio _zonas;
    private readonly ITareasServicio _tareas;

    public CopilotoServicio(
        IReportesServicio reportes,
        IOpenRouterServicio openRouter,
        IZonasServicio zonas,
        ITareasServicio tareas)
    {
        _reportes = reportes;
        _openRouter = openRouter;
        _zonas = zonas;
        _tareas = tareas;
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
                Descripcion = ArmarDescripcionZona(grupo),
                Mensaje = $"{grupo.Reportes.Count} reportes graves en una misma zona. ¿Crear zona cortada oficial?",
            };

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

    public async Task<ParteTurnoDto> RedactarParteTurnoAsync(int horas = 8, CancellationToken ct = default)
    {
        horas = Math.Clamp(horas, 1, 24);
        var hasta = DateTime.UtcNow;
        var desde = hasta.AddHours(-horas);

        // los tres servicios comparten el DbContext del request: las consultas van en serie.
        // En paralelo, EF tira "A second operation was started on this context instance".
        var todosLosReportes = await _reportes.ObtenerTodosAsync(ct);
        var zonas = await _zonas.ObtenerVigentesAsync(ct);
        var tareas = await _tareas.ObtenerTodosAsync(ct);

        var recientes = todosLosReportes
            .Where(r => r.CreatedAt >= desde && r.CreatedAt <= hasta)
            .OrderByDescending(r => r.CreatedAt)
            .ToList();

        var tareasAbiertas = tareas
            .Where(t => !string.Equals(t.Estado, EstadoTareaResuelta, StringComparison.OrdinalIgnoreCase))
            .ToList();

        var parte = new ParteTurnoDto
        {
            Desde = desde,
            Hasta = hasta,
            Total = recientes.Count,
            Criticos = recientes.Count(r => string.Equals(r.Nivel, NivelCritico, StringComparison.OrdinalIgnoreCase)),
            SinClasificar = recientes.Count(r => string.Equals(r.Nivel, NivelSinClasificar, StringComparison.OrdinalIgnoreCase)),
            ZonasVigentes = zonas.Count,
            TareasAbiertas = tareasAbiertas.Count,
            // una tarea abierta sin cuadrilla es la que nadie tomó todavía
            TareasSinAsignar = tareasAbiertas.Count(t => t.CuadrillaId is null),
        };

        // sin reportes en la ventana el parte es honesto y no gastamos una llamada a la IA
        if (parte.Total == 0)
        {
            parte.Texto = $"No hubo reportes en las últimas {horas} horas.";
            parte.GeneradoPorIa = false;
            return parte;
        }

        parte.Texto = ArmarPartePorReglas(horas, parte);

        const string sistema =
            "Sos copiloto de COE. Redactá el parte de turno en español, máximo 10 líneas, sin inventar datos, " +
            "usando solo los números y reportes provistos. No des órdenes; informá.";

        var usuario = JsonSerializer.Serialize(new
        {
            horas,
            desde,
            hasta,
            total = parte.Total,
            criticos = parte.Criticos,
            sinClasificar = parte.SinClasificar,
            zonasVigentes = parte.ZonasVigentes,
            tareasAbiertas = parte.TareasAbiertas,
            tareasSinAsignar = parte.TareasSinAsignar,
            reportes = recientes.Take(20).Select(r => new
            {
                r.Descripcion,
                r.Nivel,
                r.Direccion,
                r.CreatedAt,
                r.TareaEstado,
                r.ZonaCortadaId,
            }),
            instruccionSalida = "Devolvé SOLO JSON válido con la clave \"texto\".",
        });

        var json = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: true, modelo: null, ct);
        var textoIa = ExtraerTextoParte(json);

        if (textoIa is null)
            return parte; // queda el texto por reglas y GeneradoPorIa = false

        parte.Texto = textoIa;
        parte.GeneradoPorIa = true;
        return parte;
    }

    public async Task<IReadOnlyList<ParSimilarDto>> DetectarParesSimilaresAsync(
        double metros = 300,
        int horas = 6,
        CancellationToken ct = default)
    {
        metros = Math.Clamp(metros, 50, 1000);
        horas = Math.Clamp(horas, 1, 24);
        var hasta = DateTime.UtcNow;
        var desde = hasta.AddHours(-horas);

        var todos = await _reportes.ObtenerTodosAsync(ct);

        // universo: reportes de la ventana con coordenadas válidas (descarto el (0,0) que es "sin punto")
        var candidatos = todos
            .Where(r => r.CreatedAt >= desde && r.CreatedAt <= hasta)
            .Where(r => r.Lat != 0 || r.Lng != 0)
            .OrderByDescending(r => r.CreatedAt)
            .Take(200) // tope defensivo: el cruce de pares es O(n²)
            .ToList();

        if (candidatos.Count < 2)
            return Array.Empty<ParSimilarDto>();

        // la regla de 50 m / 2 h ya los agrupó: esos pares no se vuelven a proponer
        var grupos = await DetectarDuplicadosAsync(ct);
        var grupoPorReporte = new Dictionary<Guid, int>();
        for (var i = 0; i < grupos.Count; i++)
        {
            foreach (var reporte in grupos[i].Reportes)
                grupoPorReporte[reporte.Id] = i;
        }

        var paresCandidatos = new List<(ReporteDto A, ReporteDto B, double Distancia)>();
        for (var i = 0; i < candidatos.Count; i++)
        {
            for (var j = i + 1; j < candidatos.Count; j++)
            {
                var a = candidatos[i];
                var b = candidatos[j];

                // si los dos ya están en el mismo grupo de la regla, no aporta nada mostrarlos acá
                if (grupoPorReporte.TryGetValue(a.Id, out var grupoA)
                    && grupoPorReporte.TryGetValue(b.Id, out var grupoB)
                    && grupoA == grupoB)
                    continue;

                var distancia = DistanciaEnMetros(a.Lat, a.Lng, b.Lat, b.Lng);
                if (distancia <= metros)
                    paresCandidatos.Add((a, b, distancia));
            }
        }

        // máximo 10 pares por pedido, los más cercanos primero
        var topPares = paresCandidatos
            .OrderBy(p => p.Distancia)
            .Take(10)
            .ToList();

        if (topPares.Count == 0)
            return Array.Empty<ParSimilarDto>();

        // lista numerada de reportes involucrados: los índices del JSON de la IA apuntan acá
        var reportesNumerados = new List<ReporteDto>();
        var indicePorReporte = new Dictionary<Guid, int>();
        foreach (var (a, b, _) in topPares)
        {
            foreach (var reporte in new[] { a, b })
            {
                if (indicePorReporte.ContainsKey(reporte.Id))
                    continue;

                indicePorReporte[reporte.Id] = reportesNumerados.Count;
                reportesNumerados.Add(reporte);
            }
        }

        // los únicos pares aceptables son los candidatos que mandamos: la IA filtra, no inventa
        var paresValidos = new HashSet<(int, int)>();
        foreach (var (a, b, _) in topPares)
        {
            var ia = indicePorReporte[a.Id];
            var ib = indicePorReporte[b.Id];
            paresValidos.Add(ia < ib ? (ia, ib) : (ib, ia));
        }

        const string sistema =
            "Sos copiloto de un COE ante inundaciones. Te paso reportes numerados y pares candidatos por cercanía. " +
            "Devolvé SOLO un array JSON [{\"a\":0,\"b\":1,\"motivo\":\"...\"}] con los pares que describan el MISMO hecho. " +
            "Los índices refieren a la lista numerada. El motivo es una frase corta en español, máximo 15 palabras. " +
            "No inventes datos. Si ningún par es el mismo hecho, devolvé [ ].";

        var usuario = JsonSerializer.Serialize(new
        {
            metros,
            horas,
            reportes = reportesNumerados.Select((r, indice) => new
            {
                n = indice,
                r.Descripcion,
                r.Nivel,
                r.Direccion,
                r.CreatedAt,
            }),
            pares = topPares.Select(p => new
            {
                a = indicePorReporte[p.A.Id],
                b = indicePorReporte[p.B.Id],
                distanciaMetros = Math.Round(p.Distancia, 1),
            }),
        });

        var json = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: true, modelo: null, ct);
        var elegidos = ExtraerParesElegidos(json, reportesNumerados.Count);

        // OpenRouter caído o respuesta inválida: no arriesgamos falsos positivos, lista vacía
        if (elegidos.Count == 0)
            return Array.Empty<ParSimilarDto>();

        var resultado = new List<ParSimilarDto>();
        var yaPropuestos = new HashSet<(int, int)>();
        foreach (var (indiceA, indiceB, motivo) in elegidos)
        {
            var a = reportesNumerados[indiceA];
            var b = reportesNumerados[indiceB];
            var clave = indiceA < indiceB ? (indiceA, indiceB) : (indiceB, indiceA);
            if (!paresValidos.Contains(clave))
                continue;
            if (!yaPropuestos.Add(clave))
                continue;

            var distancia = DistanciaEnMetros(a.Lat, a.Lng, b.Lat, b.Lng);
            resultado.Add(new ParSimilarDto
            {
                ReporteAId = a.Id,
                ReporteBId = b.Id,
                DistanciaMetros = Math.Round(distancia, 1),
                Motivo = motivo,
            });
        }

        return resultado
            .OrderBy(p => p.DistanciaMetros)
            .Take(10)
            .ToList();
    }

    // Texto del parte armado por reglas: se usa cuando no hay IA o la respuesta no sirve.
    private static string ArmarPartePorReglas(int horas, ParteTurnoDto parte)
    {
        return $"Parte de las últimas {horas} horas: {parte.Total} reportes, {parte.Criticos} críticos, " +
               $"{parte.SinClasificar} sin clasificar. Zonas cortadas vigentes: {parte.ZonasVigentes}. " +
               $"Tareas abiertas: {parte.TareasAbiertas}, sin asignar: {parte.TareasSinAsignar}.";
    }

    // La IA puede devolver el texto como {"texto": "..."} o como string suelto; si no hay nada usable devuelvo null.
    private static string? ExtraerTextoParte(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return null;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerJson(json));
            var root = doc.RootElement;

            var texto = root.ValueKind == JsonValueKind.String
                ? root.GetString()
                : root.ValueKind == JsonValueKind.Object
                    ? ObtenerString(root, "texto", "Texto")
                    : null;

            if (string.IsNullOrWhiteSpace(texto))
                return null;

            // el pedido es de 10 líneas como máximo: recorto por si el modelo se estira
            var lineas = texto
                .Replace("\r\n", "\n")
                .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Take(10);

            var resultado = string.Join("\n", lineas).Trim();
            return string.IsNullOrWhiteSpace(resultado) ? null : resultado;
        }
        catch
        {
            return null;
        }
    }

    // El sistema pide un array JSON: acá lo recorto a [..] y leo los pares válidos.
    private static List<(int A, int B, string Motivo)> ExtraerParesElegidos(string? json, int cantidadReportes)
    {
        var elegidos = new List<(int A, int B, string Motivo)>();
        if (string.IsNullOrWhiteSpace(json))
            return elegidos;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerArregloJson(json));
            if (doc.RootElement.ValueKind != JsonValueKind.Array)
                return elegidos;

            foreach (var item in doc.RootElement.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                    continue;

                if (!TryObtenerEntero(item, "a", out var a) || !TryObtenerEntero(item, "b", out var b))
                    continue;

                if (a == b || a < 0 || b < 0 || a >= cantidadReportes || b >= cantidadReportes)
                    continue;

                var motivo = ObtenerString(item, "motivo", "Motivo") ?? "Reportes cercanos que podrían ser el mismo hecho.";
                elegidos.Add((a, b, LimitarPalabras(motivo, 15)));

                if (elegidos.Count == 10)
                    break;
            }
        }
        catch
        {
            // JSON inválido: devuelvo lo poco o nada que se haya podido leer
        }

        return elegidos;
    }

    private static bool TryObtenerEntero(JsonElement item, string nombre, out int valor)
    {
        valor = 0;

        if (!item.TryGetProperty(nombre, out var propiedad))
            return false;

        if (propiedad.ValueKind == JsonValueKind.Number && propiedad.TryGetInt32(out valor))
            return true;

        return propiedad.ValueKind == JsonValueKind.String
            && int.TryParse(propiedad.GetString(), out valor);
    }

    private static string LimitarPalabras(string texto, int maximo)
    {
        var palabras = texto.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return palabras.Length <= maximo ? string.Join(' ', palabras) : string.Join(' ', palabras.Take(maximo));
    }

    private static string ExtraerArregloJson(string texto)
    {
        var inicio = texto.IndexOf('[');
        var fin = texto.LastIndexOf(']');
        return inicio >= 0 && fin > inicio ? texto[inicio..(fin + 1)] : texto;
    }

    // La descripción se arma con los datos que ya tenemos del grupo, sin IA:
    // es determinística, no gasta cuota y el operador la puede editar antes de guardar.
    private static string ArmarDescripcionZona(GrupoDuplicadosDto grupo)
    {
        var direccion = grupo.Reportes
            .Select(r => r.Direccion)
            .FirstOrDefault(d => !string.IsNullOrWhiteSpace(d))?.Trim();
        var detalle = grupo.Reportes
            .Select(r => r.Descripcion)
            .FirstOrDefault(d => !string.IsNullOrWhiteSpace(d))?.Trim();

        var donde = string.IsNullOrWhiteSpace(direccion)
            ? "una zona sin dirección registrada"
            : direccion;
        var encabezado = $"{grupo.Reportes.Count} reportes críticos en {donde}";
        var frase = string.IsNullOrWhiteSpace(detalle)
            ? encabezado
            : $"{encabezado}. {char.ToUpperInvariant(detalle[0])}{detalle[1..]}";

        return frase;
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
