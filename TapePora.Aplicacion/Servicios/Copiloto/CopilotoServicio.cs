using System.Globalization;
using System.Text.Json;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.DTOs;
using TapePora.Dominio.Modulos.Turnos.Entities;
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
    private const int MaximaPrioridadesTurno = 5;
    // memoria Tiky recuperada como contexto: NO reordena ni filtra; tope de recall.
    private const int MaximaMemoriaTurno = 5;
    // aprendizaje automático (S1): máximo 2 memorias por llamada y una llamada por hora.
    private const int MaximoAprendizaje = 2;
    // S5: tope del parte estructurado (titular + viñetas).
    private const int MaximoPuntosParte = 6;
    private const int MaximasPalabrasPunto = 30;
    private static readonly TimeSpan IntervaloAprendizaje = TimeSpan.FromMinutes(60);
    private static readonly object CandadoAprendizaje = new();
    private static DateTime _ultimoAprendizajeUtc = DateTime.MinValue;

    private readonly IReportesServicio _reportes;
    private readonly IOpenRouterServicio _openRouter;
    private readonly IZonasServicio _zonas;
    private readonly ITareasServicio _tareas;
    private readonly ITikyMemoriaServicio _memoria;
    private readonly IRepositorioTurnos _turnos;
    // read side of the panels: only ResumirSituacionAsync uses it, for the cache signature (S4ter)
    private readonly IConsultasPanel _consultasPanel;

    public CopilotoServicio(
        IReportesServicio reportes,
        IOpenRouterServicio openRouter,
        IZonasServicio zonas,
        ITareasServicio tareas,
        ITikyMemoriaServicio memoria,
        IRepositorioTurnos turnos,
        IConsultasPanel consultasPanel)
    {
        _reportes = reportes;
        _openRouter = openRouter;
        _zonas = zonas;
        _tareas = tareas;
        _memoria = memoria;
        _turnos = turnos;
        _consultasPanel = consultasPanel;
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

    public async Task<ResumenSituacionDto> ResumirSituacionAsync(
        int minutos = 60,
        string? zona = null,
        bool forzar = false,
        CancellationToken ct = default)
    {
        minutos = Math.Clamp(minutos, 5, 1440);

        // S4ter: the cache key is the signature of the stable counters (read through the panel read
        // side, projected in SQL); nothing time-relative takes part in it. `forzar` is the manual
        // refresh and only skips the stored entry, never the single flight.
        var contadores = await _consultasPanel.ObtenerContadoresAsync(ct);
        var firma = CacheSituacionCopiloto.BuildSignature(contadores, minutos, zona);

        return await CacheSituacionCopiloto.GetOrCreateAsync(
            firma,
            forzar,
            vuelo => GenerarResumenSituacionAsync(minutos, zona, vuelo),
            ct);
    }

    // Same call this method always made: same window, same prompt, same payload, same fallback text.
    // Only the cache and the single flight are new in front of it (S4ter); the memory recall and the
    // provider stay exactly as they were. `Cacheable` is false when the model answered nothing, so the
    // rule-based text of today is returned but never stored for the next 30 minutes.
    private async Task<GeneratedSummary> GenerarResumenSituacionAsync(int minutos, string? zona, CancellationToken ct)
    {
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

        // Recall de memoria Tiky (global) ANTES de la IA: se agrega como contexto.
        // Fallback sin memoria: si no hay nada o falla, payload idéntico al anterior.
        var memoria = await RecuperarMemoriaTurnoAsync("zona critico", ct);
        resultado.Memorias = memoria.Select(ARecuerdo).ToList();

        string usuario;
        if (memoria.Count == 0)
        {
            usuario = JsonSerializer.Serialize(new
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
        }
        else
        {
            usuario = JsonSerializer.Serialize(new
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
                memoria = memoria.Select(m => new
                {
                    m.Title,
                    m.Content,
                    m.Type,
                    m.TopicKey,
                    m.Scope,
                }),
            });
        }

        var texto = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: false, modelo: null, ct);
        var respondioElProveedor = !string.IsNullOrWhiteSpace(texto);
        if (respondioElProveedor)
            resultado.Texto = texto!.Trim();

        return new GeneratedSummary(resultado, respondioElProveedor);
    }

    public async Task<ParteTurnoDto> RedactarParteTurnoAsync(int horas = 8, Guid? usuarioId = null, CancellationToken ct = default)
    {
        horas = Math.Clamp(horas, 1, 24);
        var hasta = DateTime.UtcNow;

        // S7: con turno definido la ventana arranca en su inicio; sin turno, la móvil de siempre.
        // S9: el turno se resuelve con la elección del usuario (si contiene ahora) y si no con el reloj.
        var turnoActual = await ResolverTurnoAsync(usuarioId, ct);
        var inicioTurnoUtc = turnoActual?.InicioUtcPara(hasta);
        var desde = inicioTurnoUtc is { } inicio && inicio < hasta ? inicio : hasta.AddHours(-horas);

        return await RedactarParteAsync(desde, hasta, turnoActual, esRelevo: false, ct);
    }

    // S10: parte del turno ANTERIOR completo (relevo para quien entra). null = no hay turno
    // anterior definido: la UI cae directo al parte normal (fallback sin errores visibles).
    public async Task<ParteTurnoDto?> RedactarParteRelevoAsync(Guid? usuarioId = null, CancellationToken ct = default)
    {
        var hasta = DateTime.UtcNow;
        var turnoActual = await ResolverTurnoAsync(usuarioId, ct);
        if (turnoActual?.InicioUtcPara(hasta) is not { } inicioActual)
            return null; // sin turno que contenga ahora: sin relevo

        try
        {
            // el turno anterior es el que contiene al minuto previo al inicio del actual
            var corte = inicioActual.AddMinutes(-1);
            var activos = await _turnos.ObtenerActivosAsync(ct);
            var anterior = activos.FirstOrDefault(t => t.Id != turnoActual.Id && t.InicioUtcPara(corte) is not null);
            var desde = anterior?.InicioUtcPara(corte);
            if (anterior is null || desde is null)
                return null;

            return await RedactarParteAsync(desde.Value, inicioActual, anterior, esRelevo: true, ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return null;
        }
    }

    // Cuerpo común del parte (normal y relevo): ventana explícita + turno ya resuelto.
    private async Task<ParteTurnoDto> RedactarParteAsync(DateTime desde, DateTime hasta, Turno? turno, bool esRelevo, CancellationToken ct)
    {
        var horas = Math.Max(1, (int)Math.Round((hasta - desde).TotalHours));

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
            // S10: nombre del turno de la ventana (en el relevo es el del turno anterior) y
            // ventana en hora local del COE (UTC-3) para mostrarla en el encabezado.
            TurnoNombre = turno?.Nombre,
            Ventana = turno is null ? null : $"{HoraCoe(desde)} a {HoraCoe(hasta)}",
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
            "Sos copiloto de COE. Redactá el parte de turno en español claro, sin inventar datos, usando solo " +
            "los números y reportes provistos. No des órdenes; informá.";

        // Recall de memoria Tiky (global) ANTES de la IA: se agrega como contexto.
        // Fallback sin memoria: si no hay nada o falla, payload idéntico al anterior; GeneradoPorIa no cambia.
        var memoria = await RecuperarMemoriaTurnoAsync("turno tarea", ct);
        // S8: los chips del tab Turno muestran SOLO lo aprendido en turnos anteriores
        // (type=aprendizaje). El contexto para la IA sigue siendo el recall contextual de arriba.
        parte.Memorias = (await MemoriasAprendidasAsync(ct)).Select(ARecuerdo).ToList();

        string usuario;
        if (memoria.Count == 0)
        {
            usuario = JsonSerializer.Serialize(new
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
                instruccionSalida = "Devolvé SOLO JSON válido con las claves \"titular\" (una línea) y \"puntos\" (array de strings, una oración por punto).",
                nombreTurno = turno?.Nombre,
            });
        }
        else
        {
            usuario = JsonSerializer.Serialize(new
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
                instruccionSalida = "Devolvé SOLO JSON válido con las claves \"titular\" (una línea) y \"puntos\" (array de strings, una oración por punto).",
                nombreTurno = turno?.Nombre,
                memoria = memoria.Select(m => new
                {
                    m.Title,
                    m.Content,
                    m.Type,
                    m.TopicKey,
                    m.Scope,
                }),
            });
        }

        var json = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: true, modelo: null, ct);
        // S5: primero el camino estructurado {titular, puntos}; si el JSON no sirve, el camino
        // viejo ({"texto"} o texto suelto); si tampoco, queda el texto por reglas.
        if (AplicarParteEstructurado(parte, json))
        {
            parte.GeneradoPorIa = true;
        }
        else
        {
            var textoIa = ExtraerTextoParte(json);
            if (textoIa is not null)
            {
                parte.Texto = textoIa;
                parte.GeneradoPorIa = true;
            }
        }

        // Aprendizaje automático (S1): al cierre del parte, Tiky destila 0-2 memorias de estos
        // mismos datos y las guarda con mem_save. Corre en ambas salidas (IA o reglas) y no
        // puede romper el parte: cualquier fallo queda cubierto adentro del método.
        // S10: el relevo NO dispara aprendizaje (sólo el parte normal del turno actual; el gate
        // S7 ya asegura una-vez-por-turno).
        if (!esRelevo)
            await AprenderDelTurnoAsync(parte, recientes, memoria, turno, ct);

        return parte;
    }

    // Hora en local del COE (UTC-3) para mostrar en la UI; el valor llega en UTC sin importar
    // el Kind de DateTime (los dos caminos lo construyen con aritmética UTC).
    private static string HoraCoe(DateTime valorUtc) =>
        DateTime.SpecifyKind(valorUtc, DateTimeKind.Utc).AddHours(Turno.OffsetHorasCoe).ToString("HH:mm");

    public async Task<PrioridadesTurnoRespuesta> ObtenerPrioridadesTurnoAsync(CancellationToken ct = default)
    {
        var ahoraMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        // los tres servicios comparten el DbContext del request: las consultas van en serie.
        var reportes = await _reportes.ObtenerTodosAsync(ct);
        var tareas = await _tareas.ObtenerTodosAsync(ct);

        var prioridades = new List<PrioridadTurnoDto>();

        // Reportes sin tarea: los críticos primero (peso 0), luego el resto (peso 2).
        foreach (var reporte in reportes)
        {
            if (reporte.TareaId is not null)
                continue;

            var critica = string.Equals(reporte.Nivel, NivelCritico, StringComparison.Ordinal);
            var desde = FechaMs(reporte.CreatedAt);
            var motivoRegla = $"Sin tarea asignada · espera {EsperaTexto(desde, ahoraMs)}";
            var id = reporte.Id.ToString();

            prioridades.Add(new PrioridadTurnoDto
            {
                Clave = $"reporte-{id}",
                Titulo = $"{NumeroReporte(reporte.Numero)} · {NivelTexto(reporte.Nivel)}",
                Motivo = motivoRegla,
                Critica = critica,
                Ruta = $"/reportes/{id}",
                Peso = critica ? 0 : 2,
                Desde = desde,
                MotivoRegla = motivoRegla,
                MotivoIa = null,
            });
        }

        // Tareas abiertas sin cuadrilla (peso 1).
        foreach (var tarea in tareas)
        {
            if (string.Equals(tarea.Estado, EstadoTareaResuelta, StringComparison.Ordinal) || tarea.CuadrillaId is not null)
                continue;

            var desde = FechaMs(tarea.CreatedAt);
            var motivoRegla = $"Sin cuadrilla · espera {EsperaTexto(desde, ahoraMs)}";
            var id = tarea.Id.ToString();

            prioridades.Add(new PrioridadTurnoDto
            {
                Clave = $"tarea-{id}",
                Titulo = $"Tarea de {NumeroReporte(tarea.ReporteNumero)}",
                Motivo = motivoRegla,
                Critica = false,
                Ruta = $"/tareas/{id}",
                Peso = 1,
                Desde = desde,
                MotivoRegla = motivoRegla,
                MotivoIa = null,
            });
        }

        // La IA no filtra ni reordena: se aplica después de elegir y ordenar por reglas.
        var ordenadas = prioridades
            .OrderBy(p => p.Peso)
            .ThenBy(p => p.Desde)
            .Take(MaximaPrioridadesTurno)
            .ToList();

        // Recall de memoria Tiky: se agrega como contexto, NUNCA reordena ni filtra `ordenadas`.
        // Fallback sin memoria: si la memoria falla o no hay nada, sigue exactamente como antes (memoriaCount=0).
        var memoria = await RecuperarMemoriaTurnoAsync(query: null, ct);
        var memoriaCount = memoria.Count;

        if (ordenadas.Count > 0)
            await RedactarMotivosConIaAsync(ordenadas, memoria, ct);

        return new PrioridadesTurnoRespuesta
        {
            Prioridades = ordenadas,
            MemoriaUsada = memoriaCount > 0,
            MemoriaCount = memoriaCount,
        };
    }

    public Task<TikyMemoriaDto?> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default)
        => _memoria.mem_save(memoria, ct);

    public Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = 10,
        CancellationToken ct = default)
        => _memoria.mem_search(query, scope, type, topicKey, session, topK, ct);

    // Recall de memoria Tiky para el turno. No toca el orden. Cualquier fallo -> lista vacía (fallback sin memoria).
    // S6: recall con acote temático por panel; si la consulta contextual no trae nada, se cae
    // al global top-5 (comportamiento previo) para no perder recuerdos. No toca el orden.
    private async Task<IReadOnlyList<TikyMemoriaDto>> RecuperarMemoriaTurnoAsync(string? query, CancellationToken ct)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(query))
            {
                var contextuales = await _memoria.mem_search(query: query, scope: null, type: null, topicKey: null, session: null, topK: MaximaMemoriaTurno, ct: ct);
                if (contextuales.Count > 0)
                    return contextuales;
            }

            return await _memoria.mem_search(query: null, scope: null, type: null, topicKey: null, session: null, topK: MaximaMemoriaTurno, ct: ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return Array.Empty<TikyMemoriaDto>();
        }
    }

    // Proyección memoria Tiky -> chip para el COE.
    private static MemoriaRecuerdoDto ARecuerdo(TikyMemoriaDto memoria) => new()
    {
        Titulo = memoria.Title,
        Contenido = memoria.Content,
        Tipo = memoria.Type,
        TopicKey = memoria.TopicKey,
        Actualizado = memoria.UpdatedAt,
    };

    // Memorias type=aprendizaje para los chips del tab Turno (S8). Cualquier fallo -> vacío.
    private async Task<IReadOnlyList<TikyMemoriaDto>> MemoriasAprendidasAsync(CancellationToken ct)
    {
        try
        {
            return await _memoria.mem_search(query: null, scope: null, type: "aprendizaje", topicKey: null, session: null, topK: MaximaMemoriaTurno, ct: ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return Array.Empty<TikyMemoriaDto>();
        }
    }

    // Throttle atómico del aprendizaje: el COE puede reabrir el tab Turno muchas veces por
    // turno; sólo la primera apertura de cada hora dispara la llamada de aprendizaje.
    private static bool TomarTurnoAprendizaje()
    {
        lock (CandadoAprendizaje)
        {
            var ahora = DateTime.UtcNow;
            if (ahora - _ultimoAprendizajeUtc < IntervaloAprendizaje)
                return false;

            _ultimoAprendizajeUtc = ahora;
            return true;
        }
    }

    // Gate del aprendizaje (S7): una vez por turno si hay turno definido; sin turno, el
    // throttle en memoria de 60 min de siempre. El persistido se marca al terminar de aprender.
    private async Task<bool> PuedeAprenderAsync(Turno? turno, DateTime hastaUtc, CancellationToken ct)
    {
        if (turno is null)
            return TomarTurnoAprendizaje();

        var inicioTurnoUtc = turno.InicioUtcPara(hastaUtc);
        if (inicioTurnoUtc is null)
            return TomarTurnoAprendizaje();

        return turno.UltimoAprendizajeEnUtc is not { } ultimo || ultimo < inicioTurnoUtc;
    }

    // Turno del usuario (S9): el que eligió al ingresar si su ventana contiene el momento actual;
    // si no (o si no eligió), el del reloj. Sin turnos activos o con fallo -> null (aplican fallbacks).
    private async Task<Turno?> ResolverTurnoAsync(Guid? usuarioId, CancellationToken ct)
    {
        try
        {
            var ahoraUtc = DateTime.UtcNow;
            var activos = await _turnos.ObtenerActivosAsync(ct);

            if (usuarioId is { } id)
            {
                var elegidoId = await _turnos.ObtenerTurnoElegidoAsync(id, ct);
                var elegido = activos.FirstOrDefault(t => t.Id == elegidoId && t.InicioUtcPara(ahoraUtc) is not null);
                if (elegido is not null)
                    return elegido;
            }

            foreach (var turno in activos)
            {
                if (turno.InicioUtcPara(ahoraUtc) is not null)
                    return turno;
            }

            return null;
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return null;
        }
    }

    // Estado de turnos para el paso de login (S9). Cualquier fallo -> estado vacío (la UI
    // cae en "entrar directo", igual que antes de existir el paso).
    public async Task<TurnoEstadoDto> ObtenerEstadoTurnoAsync(Guid? usuarioId, CancellationToken ct = default)
    {
        try
        {
            var activos = await _turnos.ObtenerActivosAsync(ct);
            var ahoraUtc = DateTime.UtcNow;
            Turno? actual = null;
            foreach (var turno in activos)
            {
                if (turno.InicioUtcPara(ahoraUtc) is not null) { actual = turno; break; }
            }

            Guid? elegido = usuarioId is { } id ? await _turnos.ObtenerTurnoElegidoAsync(id, ct) : null;

            return new TurnoEstadoDto
            {
                Turnos = activos.Select(t => new TurnoOpcionDto
                {
                    Id = t.Id,
                    Nombre = t.Nombre,
                    HoraInicio = t.HoraInicio.ToString(@"hh\:mm"),
                    HoraFin = t.HoraFin.ToString(@"hh\:mm"),
                }).ToList(),
                TurnoActualId = actual?.Id,
                TurnoElegidoId = elegido,
            };
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return new TurnoEstadoDto();
        }
    }

    public Task<bool> GuardarTurnoElegidoAsync(Guid usuarioId, Guid turnoId, CancellationToken ct = default)
        => _turnos.GuardarTurnoElegidoAsync(usuarioId, turnoId, ct);

    // Aprendizaje automático (S1): Tiky guarda 0-2 memorias derivadas SOLO de los datos del
    // turno (mismos números que ya lleva el parte). topic_key estable -> upsert actualiza en
    // vez de acumular. Fallback total: si falla la IA o la memoria, no se guarda nada y el
    // parte queda exactamente como estaba.
    private async Task AprenderDelTurnoAsync(
        ParteTurnoDto parte,
        IReadOnlyList<ReporteDto> reportes,
        IReadOnlyList<TikyMemoriaDto> memoria,
        Turno? turnoActual,
        CancellationToken ct)
    {
        if (parte.Total == 0 || !await PuedeAprenderAsync(turnoActual, parte.Hasta, ct))
            return;

        try
        {
            var sistema =
                "Sos Tiky, copiloto de un COE. Elegís qué vale la pena recordar para los próximos turnos. " +
                "Devolvé SOLO JSON válido con la clave \"memorias\": un array de 0 a " + MaximoAprendizaje + " objetos " +
                "{\"titulo\":\"...\",\"contenido\":\"...\",\"tipo\":\"aprendizaje\",\"topicKey\":\"...\"}. " +
                "Reglas: usá SOLO los datos provistos, sin inventar hechos, números ni zonas; topicKey en minúsculas y sin " +
                "espacios (ej. \"turno-zona-norte-duplicados\") para que un turno futuro actualice esa misma memoria por " +
                "upsert; titulo corto; contenido en español claro de una a dos oraciones; si nada merece recordarse, " +
                "devolvé {\"memorias\":[]}.";

            var usuario = JsonSerializer.Serialize(new
            {
                parte = new
                {
                    parte.Desde,
                    parte.Hasta,
                    parte.Total,
                    parte.Criticos,
                    parte.SinClasificar,
                    parte.ZonasVigentes,
                    parte.TareasAbiertas,
                    parte.TareasSinAsignar,
                    texto = parte.Texto,
                },
                reportes = reportes.Take(20).Select(r => new
                {
                    r.Descripcion,
                    r.Nivel,
                    r.Direccion,
                    r.TareaEstado,
                }),
                memoria = memoria.Select(m => new
                {
                    m.Title,
                    m.Content,
                    m.Type,
                    m.TopicKey,
                }),
            });

            var json = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: true, modelo: null, ct);

            foreach (var aprendida in ExtraerMemoriasAprendidas(json))
                await _memoria.mem_save(aprendida, ct);

            // gate DESPUÉS de aprender: si la IA falló, se reintenta en el mismo turno
            if (turnoActual is not null)
                await _turnos.MarcarAprendizajeAsync(turnoActual.Id, DateTime.UtcNow, ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            // IA o memoria caída: el parte sigue siendo válido; el aprendizaje espera al próximo turno.
        }
    }

    // La IA pide {"memorias":[...]}; acepto también un array suelto y descarto lo inválido.
    private static List<TikyMemoriaDto> ExtraerMemoriasAprendidas(string? json)
    {
        var aprendidas = new List<TikyMemoriaDto>();
        if (string.IsNullOrWhiteSpace(json))
            return aprendidas;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerJson(json));
            var root = doc.RootElement;

            JsonElement arreglo;
            if (root.ValueKind == JsonValueKind.Array)
                arreglo = root;
            else if (root.ValueKind == JsonValueKind.Object
                && root.TryGetProperty("memorias", out var propiedad)
                && propiedad.ValueKind == JsonValueKind.Array)
                arreglo = propiedad;
            else
                return aprendidas;

            foreach (var item in arreglo.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                    continue;

                var titulo = ObtenerString(item, "titulo", "title");
                var contenido = ObtenerString(item, "contenido", "content");
                if (titulo is null || contenido is null)
                    continue;

                aprendidas.Add(new TikyMemoriaDto
                {
                    Title = titulo,
                    Content = contenido,
                    // forzado: el motor sólo guarda aprendizajes de turno (los chips S8 dependen de este tipo)
                    Type = "aprendizaje",
                    TopicKey = TopicKeyEstable(ObtenerString(item, "topicKey", "topic_key"), titulo),
                });

                if (aprendidas.Count == MaximoAprendizaje)
                    break;
            }
        }
        catch
        {
            // JSON inválido: no se guarda nada (fallback sin memoria)
        }

        return aprendidas;
    }

    // topic_key estable para que el upsert actualice en vez de acumular. Si la IA no da uno,
    // se deriva del título de forma determinística; nunca se inventa contenido, sólo la clave.
    private static string? TopicKeyEstable(string? topicKey, string titulo)
    {
        var base64 = !string.IsNullOrWhiteSpace(topicKey) ? topicKey : $"turno-{titulo}";
        var limpio = new string(base64
            .Trim()
            .ToLowerInvariant()
            .Where(c => char.IsLetterOrDigit(c) || c is '-' or '_' or ':')
            .ToArray());

        return string.IsNullOrWhiteSpace(limpio) ? null : limpio;
    }

    // S5: la IA estructura el parte como {"titular":"...","puntos":["..."]}. Si el JSON es
    // utilizable se usa titular + viñetas y `Texto` se arma con ellos, para los consumidores
    // que siguen leyendo el campo viejo. Cualquier fallo -> false y manda el camino anterior.
    private static bool AplicarParteEstructurado(ParteTurnoDto parte, string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return false;

        try
        {
            using var doc = JsonDocument.Parse(ExtraerJson(json));
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
                return false;

            var titular = ObtenerString(root, "titular", "Titular");
            if (titular is null)
                return false;

            var puntos = new List<string>();
            if (root.TryGetProperty("puntos", out var prop) && prop.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in prop.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.String)
                        continue;

                    var punto = item.GetString()?.Trim();
                    if (!string.IsNullOrWhiteSpace(punto))
                        puntos.Add(LimitarPalabras(punto, MaximasPalabrasPunto));

                    if (puntos.Count == MaximoPuntosParte)
                        break;
                }
            }

            if (puntos.Count == 0)
                return false;

            parte.Titular = titular;
            parte.Puntos = puntos;
            parte.Texto = string.Join("\n", new[] { titular }.Concat(puntos.Select(p => $"• {p}")));
            return true;
        }
        catch
        {
            // JSON inválido: se cae al camino viejo ({"texto"} o texto por reglas)
            return false;
        }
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

    // Una sola llamada para toda la lista. La IA no recibe reportes crudos ni datos sensibles;
    // solo `clave` + `motivo` por reglas, y solo puede devolver un `motivo` reescrito por `clave`.
    private async Task RedactarMotivosConIaAsync(
        IReadOnlyList<PrioridadTurnoDto> prioridades,
        IReadOnlyList<TikyMemoriaDto> memoria,
        CancellationToken ct)
    {
        if (prioridades.Count == 0)
            return;

        const string sistema =
            "Sos redactor de motivos de prioridades de un COE. La lista y el orden ya están decididos por reglas; no los modifiques. " +
            "Devolvé SOLO JSON válido con un array de objetos {\"clave\":\"...\",\"motivo\":\"...\"}. " +
            "Un objeto por cada clave recibida, sin agregar ni quitar claves. Reescribí únicamente el motivo en español claro, " +
            "una oración breve, sin inventar datos, sin agregar hechos y sin decidir prioridad. Conservá los datos del motivo original.";

        var claves = prioridades.Select(p => new
        {
            p.Clave,
            motivo = p.MotivoRegla,
        });

        // memoria Tiky como contexto adicional, sin reordenar. Si no hay memoria, payload idéntico al anterior.
        string usuario;
        if (memoria.Count == 0)
        {
            usuario = JsonSerializer.Serialize(claves);
        }
        else
        {
            usuario = JsonSerializer.Serialize(new
            {
                prioridades = claves,
                memoria = memoria.Select(m => new
                {
                    m.Title,
                    m.Content,
                    m.Type,
                    m.TopicKey,
                    m.Scope,
                }),
            });
        }

        string? json;
        try
        {
            json = await _openRouter.GenerarAsync(sistema, usuario, imagenUrl: null, json: true, modelo: null, ct);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            // OpenRouter caído, sin cuota o con error: queda el motivo por reglas.
            return;
        }

        if (string.IsNullOrWhiteSpace(json))
            return;

        var clavesValidas = prioridades.Select(p => p.Clave).ToHashSet(StringComparer.Ordinal);
        var motivosIa = new Dictionary<string, string>(StringComparer.Ordinal);

        try
        {
            using var doc = JsonDocument.Parse(ExtraerArregloJson(json));
            if (doc.RootElement.ValueKind != JsonValueKind.Array)
                return;

            foreach (var item in doc.RootElement.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                    continue;
                if (!item.TryGetProperty("clave", out var claveProp) || claveProp.ValueKind != JsonValueKind.String)
                    continue;
                if (!item.TryGetProperty("motivo", out var motivoProp) || motivoProp.ValueKind != JsonValueKind.String)
                    continue;

                var clave = claveProp.GetString();
                var motivo = motivoProp.GetString();
                if (string.IsNullOrWhiteSpace(clave) || string.IsNullOrWhiteSpace(motivo) || !clavesValidas.Contains(clave))
                    continue;

                var motivoNormalizado = LimitarPalabras(motivo.Replace('\r', ' ').Replace('\n', ' ').Trim(), 20);
                if (!string.IsNullOrWhiteSpace(motivoNormalizado))
                    motivosIa[clave] = motivoNormalizado;
            }
        }
        catch (JsonException)
        {
            // respuesta inválida de IA: fallback por reglas
            return;
        }

        foreach (var prioridad in prioridades)
        {
            if (!motivosIa.TryGetValue(prioridad.Clave, out var motivoIa))
                continue;

            prioridad.Motivo = motivoIa;
            prioridad.MotivoIa = motivoIa;
        }
    }

    private static long FechaMs(DateTime fecha)
    {
        var dto = fecha.Kind switch
        {
            DateTimeKind.Utc => new DateTimeOffset(fecha, TimeSpan.Zero),
            DateTimeKind.Local => new DateTimeOffset(fecha),
            _ => new DateTimeOffset(DateTime.SpecifyKind(fecha, DateTimeKind.Utc)),
        };

        return dto.ToUnixTimeMilliseconds();
    }

    private static string EsperaTexto(long desdeMs, long ahoraMs)
    {
        var minutos = Math.Max(0, (ahoraMs - desdeMs) / 60000);
        if (minutos < 60)
            return $"{minutos.ToString(CultureInfo.InvariantCulture)} min";

        var horas = minutos / 60;
        var resto = minutos % 60;
        return resto == 0
            ? $"{horas.ToString(CultureInfo.InvariantCulture)} h"
            : $"{horas.ToString(CultureInfo.InvariantCulture)} h {resto.ToString(CultureInfo.InvariantCulture)} min";
    }

    private static string NumeroReporte(int? numero)
    {
        var valor = numero is > 0 ? numero.Value : 0;
        return $"R-{valor.ToString("000", CultureInfo.InvariantCulture)}";
    }

    private static string NivelTexto(string nivel)
    {
        return nivel switch
        {
            "SePuedePasar" => "Se puede pasar",
            "Precaucion" => "Precaución",
            NivelCritico => "No se puede pasar",
            _ => "Sin clasificar",
        };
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
