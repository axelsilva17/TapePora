using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/estadisticas")]
[Authorize(Policy = "CoeOAdministrador")]
public class EstadisticasControlador : ControllerBase
{
    private readonly IUsuariosServicio _usuariosServicio;

    public EstadisticasControlador(IUsuariosServicio usuariosServicio)
    {
        _usuariosServicio = usuariosServicio;
    }

    /// <summary>Devuelve la cantidad de vecinos registrados.</summary>
    [HttpGet("vecinos-registrados")]
    [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
    public async Task<ActionResult<int>> ObtenerCantidadVecinos(CancellationToken ct)
    {
        var cantidad = await _usuariosServicio.ObtenerCantidadVecinosAsync(ct);
        return Ok(cantidad);
    }
}
