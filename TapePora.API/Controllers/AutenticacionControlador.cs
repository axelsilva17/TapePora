using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.API.Servicios;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/autenticacion")]
public class AutenticacionControlador : ControllerBase
{
    private const string NombreCookie = "tapepora.token";

    private readonly IServicioAutenticacion _autenticacion;
    private readonly IServicioTokenJwt _servicioToken;
    private readonly IHostEnvironment _entorno;

    public AutenticacionControlador(
        IServicioAutenticacion autenticacion,
        IServicioTokenJwt servicioToken,
        IHostEnvironment entorno)
    {
        _autenticacion = autenticacion;
        _servicioToken = servicioToken;
        _entorno = entorno;
    }

    /// <summary>Ingresa con la cuenta indicada y deja el JWT en una cookie httpOnly.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<UsuarioDto>> IniciarSesion([FromBody] LoginDto dto, CancellationToken ct)
    {
        if (!Enum.TryParse(dto.Rol, ignoreCase: true, out RolUsuario rol) || !Enum.IsDefined(rol))
            return Unauthorized(new { mensaje = "Credenciales inválidas." });

        var usuario = await _autenticacion.IniciarSesionAsync(dto, rol, ct);

        if (usuario is null)
            return Unauthorized(new { mensaje = "Credenciales inválidas." });

        EscribirCookie(usuario);
        return Ok(usuario);
    }

    /// <summary>Crea una cuenta de vecino, nunca un perfil operativo.</summary>
    [HttpPost("registrar")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UsuarioDto>> Registrar([FromBody] RegistrarDto dto, CancellationToken ct)
    {
        var usuario = await _autenticacion.RegistrarPersonaAsync(dto, ct);

        if (usuario is null)
            return Conflict(new { mensaje = "Ese nombre de usuario ya está en uso." });

        EscribirCookie(usuario);
        return Ok(usuario);
    }

    /// <summary>Devuelve el usuario público asociado a la cookie de sesión.</summary>
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(UsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public ActionResult<UsuarioDto> ObtenerSesion()
    {
        var identificador = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var nombreUsuario = User.FindFirstValue(ClaimTypes.Name);
        var rol = User.FindFirstValue(ClaimTypes.Role);

        if (!Guid.TryParse(identificador, out var id) ||
            string.IsNullOrWhiteSpace(nombreUsuario) ||
            string.IsNullOrWhiteSpace(rol))
        {
            return Unauthorized(new { mensaje = "Sesión inválida." });
        }

        return Ok(new UsuarioDto
        {
            Id = id,
            NombreUsuario = nombreUsuario,
            Rol = rol,
        });
    }

    /// <summary>Recuperación de contraseña. No revela si el usuario existe; reset link/token solo en Development (no hay infraestructura de email).</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<ActionResult> ForgotPassword([FromBody] RecuperarClaveDto dto, CancellationToken ct)
    {
        var resetToken = await _autenticacion.CrearResetClaveAsync(dto.NombreUsuario, ct);
        var respuesta = new Dictionary<string, object?> { ["mensaje"] = "Si la cuenta existe, se enviaron instrucciones para recuperar la contraseña." };
        if (_entorno.IsDevelopment() && resetToken is not null) { respuesta["resetToken"] = resetToken; respuesta["resetUrl"] = $"/recuperar?token={Uri.EscapeDataString(resetToken)}"; }
        return Ok(respuesta);
    }

    /// <summary>Restablece contraseña con un reset token válido (JWT `purpose=password-reset`, 30 min, un solo uso efectivo por cambio de clave).</summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult> ResetPassword([FromBody] RestablecerClaveDto dto, CancellationToken ct)
    {
        var actualizado = await _autenticacion.RestablecerClaveAsync(dto.ResetToken, dto.NuevaContrasena, ct); if (!actualizado) return Unauthorized(new { mensaje = "Token inválido, expirado o ya usado." });
        return Ok(new { mensaje = "Contraseña actualizada." });
    }

    /// <summary>Cierra la sesión borrando la cookie; es idempotente.</summary>
    [HttpPost("salir")]
    [AllowAnonymous]
    public IActionResult Salir()
    {
        Response.Cookies.Delete(NombreCookie, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = EsHttps,
            Path = "/",
        });

        return Ok(new { mensaje = "Sesión cerrada." });
    }

    private void EscribirCookie(UsuarioDto usuario)
    {
        var (token, expira) = _servicioToken.Crear(usuario);

        Response.Cookies.Append(NombreCookie, token, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = EsHttps,
            Path = "/",
            Expires = expira,
        });
    }

    // Detrás del proxy de Next/Vercel la API recibe HTTP aunque el navegador use HTTPS:
    // hay que mirar el esquema original, no sólo el de esta conexión.
    private bool EsHttps =>
        Request.IsHttps ||
        string.Equals(Request.Headers["X-Forwarded-Proto"].ToString().Split(',')[0].Trim(), "https", StringComparison.OrdinalIgnoreCase);
}
