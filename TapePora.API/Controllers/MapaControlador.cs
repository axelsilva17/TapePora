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
    // busca la cuadra de una calle en OpenStreetMap (para marcar las zonas cortadas)
    private readonly ICuadrasServicio _cuadras;

    public MapaControlador(IMapaServicio mapaServicio, ICuadrasServicio cuadras)
    {
        _mapaServicio = mapaServicio;
        _cuadras = cuadras;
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

    /// <summary>
    /// La cuadra de la calle más cercana a un punto (para dibujar una zona cortada como
    /// una línea sobre la calle en vez de un círculo). No requiere sesión: la ve el invitado.
    /// </summary>
    // GET /api/mapa/cuadra?lat=-27.46&lng=-58.83
    [HttpGet("cuadra")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(CuadraDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CuadraDto>> ObtenerCuadra([FromQuery] double lat, [FromQuery] double lng, CancellationToken ct)
    {
        // coordenadas imposibles → BadRequest (400), como validábamos en el Bloque 2
        if (lat is < -90 or > 90 || lng is < -180 or > 180)
            return BadRequest("Coordenadas inválidas.");

        var cuadra = await _cuadras.ObtenerCuadraAsync(lat, lng, ct);

        // no encontró calle cerca (o OpenStreetMap no respondió) → 404: el mapa deja el círculo
        if (cuadra is null)
            return NotFound();

        return Ok(cuadra);
    }
}
