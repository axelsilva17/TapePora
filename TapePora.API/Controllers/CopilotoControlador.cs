using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;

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

    // inyección de dependencias: ASP.NET me pasa el CopilotoServicio que registré con AddScoped
    public CopilotoControlador(ICopilotoServicio copiloto)
    {
        _copiloto = copiloto;
    }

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

    /// <summary>Resume situación reciente para el tablero del COE.</summary>
    // GET /api/copiloto/resumen?minutos=60&zona=norte
    [HttpGet("resumen")]
    [ProducesResponseType(typeof(ResumenSituacionDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResumenSituacionDto>> Resumen([FromQuery] int minutos = 60, [FromQuery] string? zona = null, CancellationToken ct = default)
    {
        var resumen = await _copiloto.ResumirSituacionAsync(minutos, zona, ct);
        return Ok(resumen);
    }
}