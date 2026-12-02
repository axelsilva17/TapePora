using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Mapa.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/mapa")]
public class MapaControlador : ControllerBase
{
    private readonly IMapaServicio _mapaServicio;

    public MapaControlador(IMapaServicio mapaServicio)
    {
        _mapaServicio = mapaServicio;
    }

    /// <summary>
    /// Puntos de estado de calle para el mapa público: solo lat, lng y nivel.
    /// No requiere sesión. No es el listado de reportes: no expone foto, comentario,
    /// dirección, número ni autor.
    /// </summary>
    [HttpGet("publico")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IReadOnlyList<PuntoMapaPublicoDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<PuntoMapaPublicoDto>>> ObtenerPuntosPublicos(CancellationToken ct)
    {
        var puntos = await _mapaServicio.ObtenerPuntosPublicosAsync(ct);
        return Ok(puntos);
    }
}
