using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.API.Controllers;

// Endpoints del "copiloto" del COE: sugerencias para ayudar al operador (nunca decide solo).
// Policy = "CoeOAdministrador": solo pueden entrar el operador del COE y el administrador
// (la regla ya existe en ExtensionesServicios, la armó el equipo para otros controllers)
[ApiController]
[Route("api/copiloto")]
[Authorize(Policy = "CoeOAdministrador")]
public class CopilotoControlador : ControllerBase
{
    private readonly ICopilotoServicio _copiloto;
    private readonly ITikyMemoriaServicio _memoria;

    // inyección de dependencias: ASP.NET me pasa el CopilotoServicio que registré con AddScoped
    public CopilotoControlador(ICopilotoServicio copiloto, ITikyMemoriaServicio memoria)
    {
        _copiloto = copiloto;
        _memoria = memoria;
    }

    // Id del usuario de la cookie JWT (la policy CoeOAdministrador garantiza sesión válida).
    private Guid? UsuarioId =>
        Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    /// <summary>Agrupa los reportes que parecen ser del mismo problema (a menos de 50 m y 2 horas).</summary>
    // GET /api/copiloto/duplicados
    [HttpGet("duplicados")]
    [ProducesResponseType(typeof(IReadOnlyList<GrupoDuplicadosDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<GrupoDuplicadosDto>>> ObtenerDuplicados(CancellationToken ct)
    {
        var grupos = await _copiloto.DetectarDuplicadosAsync(ct);
        // Ok = 200 con la lista (puede venir vacía si no hay duplicados: eso también está bien)
        return Ok(grupos);
    }

    /// <summary>Sugiere crear zona cortada oficial. El COE confirma/crea.</summary>
    // GET /api/copiloto/sugerir-zona-cortada
    [HttpGet("sugerir-zona-cortada")]
    [ProducesResponseType(typeof(IReadOnlyList<ZonaCortadaSugeridaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ZonaCortadaSugeridaDto>>> SugerirZonaCortada(CancellationToken ct)
    {
        var sugerencias = await _copiloto.SugerirZonaCortadaAsync(ct);
        return Ok(sugerencias);
    }

    /// <summary>Arma borrador de tarea. El COE revisa antes de asignar.</summary>
    // GET /api/copiloto/borrador-tarea/{reporteId}
    [HttpGet("borrador-tarea/{reporteId:guid}")]
    [ProducesResponseType(typeof(BorradorTareaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BorradorTareaDto>> BorradorTarea(Guid reporteId, CancellationToken ct)
    {
        try
        {
            var borrador = await _copiloto.ArmarBorradorTareaAsync(reporteId, ct);
            return Ok(borrador);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    /// <summary>
    /// Resume situación reciente para el tablero del COE. La respuesta es la misma de siempre; el
    /// backend reutiliza el resumen mientras los contadores no cambien y tenga menos de 30 minutos
    /// (S4ter). `forzar=true` (botón "Actualizar situación") saltea ese cacheado y pide una lectura
    /// nueva; sin el parámetro el comportamiento es el de siempre.
    /// </summary>
    // GET /api/copiloto/resumen?minutos=60&zona=norte&forzar=true
    [HttpGet("resumen")]
    [ProducesResponseType(typeof(ResumenSituacionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResumenSituacionDto>> Resumen(
        [FromQuery] int minutos = 60,
        [FromQuery] string? zona = null,
        [FromQuery] bool forzar = false,
        CancellationToken ct = default)
    {
        var resumen = await _copiloto.ResumirSituacionAsync(minutos, zona, forzar, ct);
        return Ok(resumen);
    }

    /// <summary>Redacta el parte del turno con reportes, zonas y tareas de las últimas N horas.</summary>
    // GET /api/copiloto/parte-turno?horas=8
    [HttpGet("parte-turno")]
    [ProducesResponseType(typeof(ParteTurnoDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ParteTurnoDto>> ParteTurno([FromQuery] int horas = 8, CancellationToken ct = default)
    {
        var parte = await _copiloto.RedactarParteTurnoAsync(horas, UsuarioId, ct);
        return Ok(parte);
    }

    /// <summary>Parte del turno ANTERIOR completo (relevo, S10). 404 si no hay turno anterior.</summary>
    // GET /api/copiloto/parte-turno-anterior
    [HttpGet("parte-turno-anterior")]
    [ProducesResponseType(typeof(ParteTurnoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ParteTurnoDto>> ParteTurnoAnterior(CancellationToken ct)
    {
        var parte = await _copiloto.RedactarParteRelevoAsync(UsuarioId, ct);
        if (parte is null)
            return NotFound(new { mensaje = "No hay turno anterior definido." });

        return Ok(parte);
    }

    /// <summary>Turnos activos + turno del reloj + último turno elegido del usuario (S9, paso de login).</summary>
    // GET /api/copiloto/turno
    [HttpGet("turno")]
    [ProducesResponseType(typeof(TurnoEstadoDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TurnoEstadoDto>> ObtenerTurno(CancellationToken ct)
        => Ok(await _copiloto.ObtenerEstadoTurnoAsync(UsuarioId, ct));

    /// <summary>Persiste el turno que el usuario eligió al ingresar (S9).</summary>
    // PUT /api/copiloto/turno  { "turnoId": "guid" }
    [HttpPut("turno")]
    [ProducesResponseType(typeof(TurnoEstadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TurnoEstadoDto>> GuardarTurno([FromBody] GuardarTurnoDto dto, CancellationToken ct)
    {
        if (UsuarioId is not { } usuarioId || !await _copiloto.GuardarTurnoElegidoAsync(usuarioId, dto.TurnoId, ct))
            return BadRequest(new { mensaje = "Turno inválido." });

        return Ok(await _copiloto.ObtenerEstadoTurnoAsync(usuarioId, ct));
    }

    /// <summary>
    /// Prioridades del turno por reglas; la IA solo redacta `motivo` en una sola llamada. Fallback por reglas.
    /// Envuelto en `PrioridadesTurnoRespuesta`: lista SIN reordenar + memoria Tiky (memoriaUsada/memoriaCount).
    /// </summary>
    // GET /api/copiloto/prioridades-turno
    [HttpGet("prioridades-turno")]
    [ProducesResponseType(typeof(PrioridadesTurnoRespuesta), StatusCodes.Status200OK)]
    public async Task<ActionResult<PrioridadesTurnoRespuesta>> PrioridadesTurno(CancellationToken ct = default)
    {
        var respuesta = await _copiloto.ObtenerPrioridadesTurnoAsync(ct);
        return Ok(respuesta);
    }

    /// <summary>Propone pares de reportes que podrían ser el mismo hecho (máximo 10).</summary>
    // GET /api/copiloto/pares-similares?metros=300&horas=6
    [HttpGet("pares-similares")]
    [ProducesResponseType(typeof(IReadOnlyList<ParSimilarDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ParSimilarDto>>> ParesSimilares(
        [FromQuery] double metros = 300,
        [FromQuery] int horas = 6,
        CancellationToken ct = default)
    {
        var pares = await _copiloto.DetectarParesSimilaresAsync(metros, horas, ct);
        return Ok(pares);
    }

    /// <summary>
    /// mem_save: guarda memoria Tiky (upsert por topic_key) en SQLite separado tiky-memory.db.
    /// No cambia rutas ni auth; usa la policy existente del controller. Fallback sin memoria: 503 si no se pudo guardar.
    /// </summary>
    // POST tiky-memoria (también /api/copiloto/tiky-memoria)
    [HttpPost("tiky-memoria")]
    [HttpPost("/tiky-memoria")]
    [ProducesResponseType(typeof(TikyMemoriaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<TikyMemoriaDto>> GuardarMemoriaTiky([FromBody] TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        var guardada = await _copiloto.mem_save(memoria, ct);
        if (guardada is null)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, "Memoria Tiky no disponible.");

        return Ok(guardada);
    }

    /// <summary>mem_update: actualizar memoria por id exacto; `mem_save` para crear/upsert.</summary>
    // POST tiky-memoria/update
    [HttpPost("tiky-memoria/update")]
    [ProducesResponseType(typeof(TikyMemoriaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TikyMemoriaDto>> ActualizarMemoriaTiky([FromBody] TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        var actualizada = await _memoria.mem_update(memoria, ct);
        if (actualizada is null)
            return NotFound("Memoria no encontrada o no disponible.");
        return Ok(actualizada);
    }

    /// <summary>
    /// mem_search: recall de memoria Tiky. FTS5 con fallback LIKE + filtros + top_k. Fallback sin memoria: lista vacía.
    /// </summary>
    // GET tiky-memoria/buscar (también /api/copiloto/tiky-memoria/buscar)
    [HttpGet("tiky-memoria/buscar")]
    [HttpGet("/tiky-memoria/buscar")]
    [ProducesResponseType(typeof(IReadOnlyList<TikyMemoriaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<TikyMemoriaDto>>> BuscarMemoriaTiky(
        [FromQuery] string? query = null,
        [FromQuery] string? scope = null,
        [FromQuery] string? type = null,
        [FromQuery(Name = "topic_key")] string? topicKey = null,
        [FromQuery] string? session = null,
        [FromQuery(Name = "top_k")] int topK = 10,
        CancellationToken ct = default)
    {
        var resultados = await _copiloto.mem_search(query, scope, type, topicKey, session, topK, ct);
        return Ok(resultados);
    }
}