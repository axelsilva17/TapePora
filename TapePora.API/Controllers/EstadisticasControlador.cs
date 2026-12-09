using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Estadisticas.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/estadisticas")]
[Authorize(Policy = "CoeOAdministrador")]
public class EstadisticasControlador : ControllerBase
{
    private readonly IUsuariosServicio _usuariosServicio;
    private readonly IEstadisticasServicio _estadisticasServicio;

    public EstadisticasControlador(
        IUsuariosServicio usuariosServicio,
        IEstadisticasServicio estadisticasServicio)
    {
        _usuariosServicio = usuariosServicio;
        _estadisticasServicio = estadisticasServicio;
    }

    /// <summary>Devuelve la cantidad de vecinos registrados.</summary>
    [HttpGet("vecinos-registrados")]
    [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
    public async Task<ActionResult<int>> ObtenerCantidadVecinos(CancellationToken ct)
    {
        var cantidad = await _usuariosServicio.ObtenerCantidadVecinosAsync(ct);
        return Ok(cantidad);
    }

    /// <summary>Devuelve el resumen agregado para el panel de administración.</summary>
    [HttpGet("resumen")]
    [Authorize(Policy = "SoloAdministrador")]
    [ProducesResponseType(typeof(ResumenEstadisticasDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResumenEstadisticasDto>> ObtenerResumen(CancellationToken ct)
    {
        var resumen = await _estadisticasServicio.ObtenerResumenAsync(ct);
        return Ok(resumen);
    }
}
