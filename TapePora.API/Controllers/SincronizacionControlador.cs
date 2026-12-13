using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/sincronizacion")]
[Authorize]
public class SincronizacionControlador : ControllerBase
{
    private readonly ISincronizacionServicio _sincronizacionServicio;

    public SincronizacionControlador(ISincronizacionServicio sincronizacionServicio)
    {
        _sincronizacionServicio = sincronizacionServicio;
    }

    [HttpGet("panel")]
    [ProducesResponseType(typeof(PanelSincronizacionDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PanelSincronizacionDto>> ObtenerPanel(CancellationToken ct)
    {
        if (User.IsInRole("Cuadrilla"))
        {
            var idUsuarios = ObtenerIdUsuarios();
            if (idUsuarios is null)
                return Unauthorized();

            return Ok(await _sincronizacionServicio.ObtenerPanelCuadrillaAsync(idUsuarios.Value, ct));
        }

        // same roles the "CoeOAdministrador" policy protects
        if (User.IsInRole("OperadorCoe") || User.IsInRole("Administrador"))
            return Ok(await _sincronizacionServicio.ObtenerPanelCoeAsync(ct));

        // an authenticated vecino has no live panel
        return Forbid();
    }

    // the authenticated user id comes from the same claim the other controllers read
    private Guid? ObtenerIdUsuarios()
        => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
