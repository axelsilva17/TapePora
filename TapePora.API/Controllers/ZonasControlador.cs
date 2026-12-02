using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.ZonasCortadas.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/zonas")]
[Authorize]
public class ZonasControlador : ControllerBase
{
    private readonly IZonasServicio _zonasServicio;

    public ZonasControlador(IZonasServicio zonasServicio)
    {
        _zonasServicio = zonasServicio;
    }

    /// <summary>Obtiene todas las zonas cortadas, vigentes y levantadas. Solo COE/Administrador.</summary>
    [HttpGet]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(IReadOnlyList<ZonaCortadaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ZonaCortadaDto>>> ObtenerTodas(CancellationToken ct)
    {
        var zonas = await _zonasServicio.ObtenerTodasAsync(ct);
        return Ok(zonas);
    }

    /// <summary>Obtiene solo las zonas vigentes para el mapa público. No requiere sesión.</summary>
    [HttpGet("vigentes")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IReadOnlyList<ZonaCortadaPublicaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ZonaCortadaPublicaDto>>> ObtenerVigentes(CancellationToken ct)
    {
        var zonas = await _zonasServicio.ObtenerVigentesAsync(ct);
        return Ok(zonas);
    }

    /// <summary>Obtiene una zona puntual por su id. Solo COE/Administrador.</summary>
    [HttpGet("{id:guid}")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ZonaCortadaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ZonaCortadaDto>> ObtenerPorId(Guid id, CancellationToken ct)
    {
        var zona = await _zonasServicio.ObtenerPorIdAsync(id, ct);
        return zona is null ? NotFound() : Ok(zona);
    }

    /// <summary>Crea una zona cortada oficial y opcionalmente vincula un reporte y una tarea.</summary>
    [HttpPost]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ZonaCortadaDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ZonaCortadaDto>> Crear([FromBody] CrearZonaCortadaDto dto, CancellationToken ct)
    {
        var idUsuarios = ObtenerIdUsuarios();
        if (idUsuarios is null)
            return Unauthorized();

        try
        {
            var creada = await _zonasServicio.CrearAsync(dto, idUsuarios.Value, ct);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = creada.Id }, creada);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Marca una zona como levantada y registra quién y cuándo. Solo COE/Administrador.</summary>
    [HttpPatch("{id:guid}/levantar")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ZonaCortadaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ZonaCortadaDto>> Levantar(Guid id, CancellationToken ct)
    {
        var idUsuarios = ObtenerIdUsuarios();
        if (idUsuarios is null)
            return Unauthorized();

        try
        {
            var zona = await _zonasServicio.LevantarAsync(id, idUsuarios.Value, ct);
            return zona is null ? NotFound() : Ok(zona);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Vincula un reporte y/o una tarea existentes a una zona. Solo COE/Administrador.</summary>
    [HttpPost("{id:guid}/vincular")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ZonaCortadaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ZonaCortadaDto>> Vincular(Guid id, [FromBody] VincularZonaCortadaDto dto, CancellationToken ct)
    {
        try
        {
            var zona = await _zonasServicio.VincularAsync(id, dto, ct);
            return zona is null ? NotFound() : Ok(zona);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return BadRequest(ex.Message);
        }
    }

    private Guid? ObtenerIdUsuarios()
        => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
