using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/reportes")]
[Authorize]
public class ReportesControlador : ControllerBase
{
    private readonly IReportesServicio _reportesServicio;

    // 1. Inyectamos servicio de reportes
    public ReportesControlador(IReportesServicio reportesServicio)
    {
        _reportesServicio = reportesServicio;
    }

    /// <summary>Obtiene todos los reportes cargados en el sistema.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ReporteDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ReporteDto>>> ObtenerTodos(CancellationToken ct)
    {
        var reportes = await _reportesServicio.ObtenerTodosAsync(ct);
        return Ok(reportes);
    }

    /// <summary>Permite a un vecino registrar un nuevo reporte con foto y ubicación.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(ReporteDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<ReporteDto>> Crear([FromBody] CrearReporteDto dto, CancellationToken ct)
    {
        var creado = await _reportesServicio.CrearAsync(dto, ct);
        return CreatedAtAction(nameof(ObtenerTodos), new { id = creado.Id }, creado);
    }
}