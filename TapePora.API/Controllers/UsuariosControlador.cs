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
}
