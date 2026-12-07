using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Comun;
using TapePora.Aplicacion.Servicios.DTOs;
using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/tareas")]
[Authorize]
public class TareasControlador : ControllerBase
{
    private readonly ITareasServicio _tareasServicio;
    private readonly IOrdenVisitaServicio _ordenVisitaServicio;

    public TareasControlador(ITareasServicio tareasServicio, IOrdenVisitaServicio ordenVisitaServicio)
    {
        _tareasServicio = tareasServicio;
        _ordenVisitaServicio = ordenVisitaServicio;
    }

    /// <summary>Obtiene todas las tareas, sin historial, de la más nueva a la más vieja.</summary>
    [HttpGet]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(IReadOnlyList<TareaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<TareaDto>>> ObtenerTodos(CancellationToken ct)
    {
        var tareas = await _tareasServicio.ObtenerTodosAsync(ct);
        return Ok(tareas);
    }

    /// <summary>Obtiene una tarea puntual por su id, con su historial de estados.</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(TareaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TareaDto>> ObtenerPorId(Guid id, CancellationToken ct)
    {
        TareaDto? tarea;

        if (User.IsInRole("Cuadrilla"))
        {
            var idUsuarios = ObtenerIdUsuarios();
            if (idUsuarios is null)
                return Unauthorized();

            // la cuadrilla solo ve sus propias tareas, con historial
            tarea = await _tareasServicio.ObtenerPorIdParaCuadrillaAsync(id, idUsuarios.Value, ct);
        }
        else
        {
            tarea = await _tareasServicio.ObtenerPorIdAsync(id, ct);
        }

        // null = id inexistente o tarea de otra cuadrilla
        return tarea is null ? NotFound() : Ok(tarea);
    }

    /// <summary>Crea una tarea a partir de un reporte existente; opcionalmente ya asignada.</summary>
    [HttpPost]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(TareaDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TareaDto>> Crear([FromBody] CrearTareaDto dto, CancellationToken ct)
    {
        // el creador sale del token; si el claim falta o no es un Guid, la tarea queda sin creador
        var idUsuarios = Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : (Guid?)null;

        try
        {
            var creado = await _tareasServicio.CrearAsync(dto, idUsuarios, ct);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = creado.Id }, creado);
        }
        catch (Exception ex) when (ex is KeyNotFoundException or ArgumentException or InvalidOperationException)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Asigna una cuadrilla activa a una tarea; no cambia el estado ni escribe historial.</summary>
    [HttpPost("{id:guid}/asignar")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(TareaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TareaDto>> Asignar(Guid id, [FromBody] AsignarTareaDto dto, CancellationToken ct)
    {
        var idUsuarios = ObtenerIdUsuarios();
        if (idUsuarios is null)
            return Unauthorized();

        try
        {
            var asignada = await _tareasServicio.AsignarAsync(id, dto, idUsuarios.Value, ct);
            return asignada is null ? NotFound() : Ok(asignada);
        }
        catch (Exception ex) when (ex is KeyNotFoundException or ArgumentException)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Avanza el estado de una tarea y deja una fila en el historial.</summary>
    [HttpPatch("{id:guid}/estado")]
    [Authorize(Policy = "SoloCuadrilla")]
    [ProducesResponseType(typeof(TareaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TareaDto>> CambiarEstado(Guid id, [FromBody] CambiarEstadoTareaDto dto, CancellationToken ct)
    {
        var idUsuarios = ObtenerIdUsuarios();
        if (idUsuarios is null)
            return Unauthorized();

        try
        {
            var actualizada = await _tareasServicio.CambiarEstadoAsync(id, dto, idUsuarios.Value, ct);
            return actualizada is null ? NotFound() : Ok(actualizada);
        }
        // la tarea pertenece a otra cuadrilla: 403 sin escribir historial
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Elimina una tarea sin historial asociado. Solo COE/Administrador.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Eliminar(Guid id, CancellationToken ct)
    {
        var resultado = await _tareasServicio.EliminarAsync(id, ct);

        return resultado switch
        {
            ResultadoEliminacion.NoEncontrado => NotFound(),
            ResultadoEliminacion.TieneDependencias => Conflict(new { mensaje = "La tarea tiene historial asociado y no se puede eliminar." }),
            _ => NoContent(),
        };
    }

    /// <summary>Obtiene las tareas de la cuadrilla del usuario autenticado.</summary>
    [HttpGet("mias")]
    [Authorize(Policy = "SoloCuadrilla")]
    [ProducesResponseType(typeof(IReadOnlyList<TareaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<TareaDto>>> ObtenerMias(CancellationToken ct)
    {
        var idUsuarios = ObtenerIdUsuarios();
        if (idUsuarios is null)
            return Unauthorized();

        var tareas = await _tareasServicio.ObtenerMiasAsync(idUsuarios.Value, ct);
        return Ok(tareas ?? Array.Empty<TareaDto>());
    }

    /// <summary>Obtiene el historial de estados de una tarea, sin el resto de sus datos.</summary>
    [HttpGet("{id:guid}/historial")]
    [ProducesResponseType(typeof(IReadOnlyList<HistorialTareaDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<HistorialTareaDto>>> ObtenerHistorial(Guid id, CancellationToken ct)
    {
        var historial = await _tareasServicio.ObtenerHistorialAsync(id, ct);
        return historial is null ? NotFound() : Ok(historial);
    }

    /// <summary>COE guarda una sugerencia de orden de visita por cuadrilla y turno.</summary>
    [HttpPost("orden-visita")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(OrdenVisitaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OrdenVisitaDto>> GuardarOrdenVisita([FromBody] OrdenVisitaDto orden, CancellationToken ct)
    {
        try
        {
            var guardada = await _ordenVisitaServicio.GuardarOrdenAsync(orden, ct);
            return Ok(guardada);
        }
        catch (Exception ex) when (ex is ArgumentException or ArgumentNullException)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Cuadrilla lee el orden de visita por cuadrilla y turno.</summary>
    [HttpGet("orden-visita/{cuadrillaId:guid}")]
    [Authorize(Policy = "SoloCuadrilla")]
    [ProducesResponseType(typeof(OrdenVisitaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrdenVisitaDto>> ObtenerOrdenVisita(Guid cuadrillaId, [FromQuery] string? turno, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(turno))
            return BadRequest("Turno es obligatorio.");

        try
        {
            var orden = await _ordenVisitaServicio.ObtenerOrdenAsync(cuadrillaId, turno, ct);
            return orden is null ? NotFound() : Ok(orden);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    /// <summary>Cuadrilla marca una parada como visitada.</summary>
    [HttpPatch("orden-visita/{cuadrillaId:guid}/turno/{turno}/paradas/{reporteId:guid}/{tareaId:guid}/visitada")]
    [Authorize(Policy = "SoloCuadrilla")]
    [ProducesResponseType(typeof(ParadaVisitaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ParadaVisitaDto>> MarcarParadaVisitada(
        Guid cuadrillaId,
        string turno,
        Guid reporteId,
        Guid tareaId,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(turno))
            return BadRequest("Turno es obligatorio.");

        try
        {
            var marcada = await _ordenVisitaServicio.MarcarParadaVisitadaAsync(
                new MarcarParadaVisitadaDto
                {
                    CuadrillaId = cuadrillaId,
                    Turno = turno,
                    ReporteId = reporteId,
                    TareaId = tareaId,
                    Visitado = true,
                },
                ct);

            return marcada is null ? NotFound() : Ok(marcada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    // el id del usuario autenticado viene del mismo claim que usa ReportesControlador
    private Guid? ObtenerIdUsuarios()
        => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
