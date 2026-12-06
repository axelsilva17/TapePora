using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/usuarios")]
[Authorize(Policy = "SoloAdministrador")]
public class UsuariosControlador : ControllerBase
{
    private readonly IUsuariosServicio _usuariosServicio;

    public UsuariosControlador(IUsuariosServicio usuariosServicio)
    {
        _usuariosServicio = usuariosServicio;
    }

    /// <summary>Lista los usuarios; solo el rol Administrador puede consultarlo.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<UsuarioDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<UsuarioDto>>> ObtenerTodos(CancellationToken ct)
    {
        var usuarios = await _usuariosServicio.ObtenerTodosAsync(ct);
        return Ok(usuarios);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UsuarioDto>> ObtenerPorId(Guid id, CancellationToken ct)
    {
        var usuario = await _usuariosServicio.ObtenerPorIdAsync(id, ct);
        return usuario is null ? NotFound() : Ok(usuario);
    }

    [HttpPost]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UsuarioDto>> Crear([FromBody] CrearUsuarioDto dto, CancellationToken ct)
    {
        try
        {
            var creado = await _usuariosServicio.CrearAsync(dto, ct);
            return CreatedAtAction(nameof(ObtenerPorId), new { id = creado.Id }, creado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UsuarioDto>> Actualizar(Guid id, [FromBody] ActualizarUsuarioDto dto, CancellationToken ct)
    {
        try
        {
            var actualizado = await _usuariosServicio.ActualizarAsync(id, dto, ct);
            return actualizado is null ? NotFound() : Ok(actualizado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    [HttpPatch("{id:guid}/desactivar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Desactivar(Guid id, CancellationToken ct)
    {
        var desactivado = await _usuariosServicio.DesactivarAsync(id, ct);
        return desactivado ? NoContent() : NotFound();
    }

    [HttpPatch("{id:guid}/reactivar")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Reactivar(Guid id, CancellationToken ct)
    {
        var reactivado = await _usuariosServicio.ReactivarAsync(id, ct);
        return reactivado ? NoContent() : NotFound();
    }
}