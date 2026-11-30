using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/cuadrillas")]
[Authorize(Policy = "CoeOAdministrador")]
public class CuadrillasControlador : ControllerBase
{
    private readonly ICuadrillasServicio _cuadrillasServicio;

    public CuadrillasControlador(ICuadrillasServicio cuadrillasServicio)
    {
        _cuadrillasServicio = cuadrillasServicio;
    }

    /// <summary>Obtiene las cuadrillas activas, ordenadas por nombre, para el formulario de tareas.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CuadrillaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CuadrillaDto>>> ObtenerActivas(CancellationToken ct)
    {
        var cuadrillas = await _cuadrillasServicio.ObtenerActivasAsync(ct);
        return Ok(cuadrillas);
    }
}
