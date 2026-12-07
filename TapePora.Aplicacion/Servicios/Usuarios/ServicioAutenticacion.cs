using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Servicios.Usuarios;

public class ServicioAutenticacion : IServicioAutenticacion
{
    private readonly IRepositorioUsuarios _repositorio;
    private readonly IServicioClaves _claves;
    private readonly IConfiguration _configuracion;

    private const string ResetPurpose = "password-reset";

    public ServicioAutenticacion(IRepositorioUsuarios repositorio, IServicioClaves claves, IConfiguration configuracion)
    {
        _repositorio = repositorio;
        _claves = claves;
        _configuracion = configuracion;
    }

    public async Task<UsuarioDto?> IniciarSesionAsync(LoginDto dto, RolUsuario rol, CancellationToken ct = default)
    {
        var nombreUsuario = (dto.NombreUsuario ?? string.Empty).Trim().ToLowerInvariant();
        var usuario = await _repositorio.ObtenerPorNombreUsuarioAsync(nombreUsuario, ct);
        
        if (usuario is null || usuario.Rol != rol || !usuario.Activo)
        return null;

        if (!_claves.Verificar(dto.Clave ?? string.Empty, usuario.ClaveHash))
            return null;

        return Mapear(usuario);
    }

    public async Task<UsuarioDto?> RegistrarPersonaAsync(RegistrarDto dto, CancellationToken ct = default)
    {
        var nombreUsuario = (dto.NombreUsuario ?? string.Empty).Trim().ToLowerInvariant();

        if (await _repositorio.ObtenerPorNombreUsuarioAsync(nombreUsuario, ct) is not null)
            return null;

        // La entidad Usuario no tiene columnas de nombre ni apellido: solo se persiste nombreUsuario.
        var usuario = new Usuario
        {
            NombreUsuario = nombreUsuario,
            ClaveHash = _claves.Hash(dto.Clave ?? string.Empty),
            Rol = RolUsuario.Persona,
        };

        await _repositorio.AgregarAsync(usuario, ct);
        return Mapear(usuario);
    }

    public async Task<string?> CrearResetClaveAsync(string nombreUsuario, CancellationToken ct = default)
    {
        var normalizado = (nombreUsuario ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizado.Length == 0) return null;
        var usuario = await _repositorio.ObtenerPorNombreUsuarioAsync(normalizado, ct); if (usuario is null || !usuario.Activo) return null;

        var claims = new[] { new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()), new Claim(ClaimTypes.Name, usuario.NombreUsuario), new Claim("purpose", ResetPurpose), new Claim("pwd", PwdStamp(usuario.ClaveHash)) };
        var credenciales = new SigningCredentials(ClaveSimetrica(), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(issuer: _configuracion["Jwt:Issuer"], audience: _configuracion["Jwt:Audience"], claims: claims, expires: DateTime.UtcNow.AddMinutes(30), signingCredentials: credenciales);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public async Task<bool> RestablecerClaveAsync(string resetToken, string nuevaContrasena, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(resetToken) || string.IsNullOrWhiteSpace(nuevaContrasena) || nuevaContrasena.Length < 6) return false;
        try
        {
            var handler = new JwtSecurityTokenHandler();
            var principal = handler.ValidateToken(resetToken, new TokenValidationParameters { ValidateIssuer = true, ValidIssuer = _configuracion["Jwt:Issuer"], ValidateAudience = true, ValidAudience = _configuracion["Jwt:Audience"], ValidateLifetime = true, ValidateIssuerSigningKey = true, IssuerSigningKey = ClaveSimetrica() }, out _);
            if (principal.FindFirst("purpose")?.Value != ResetPurpose) return false;
            if (!Guid.TryParse(principal.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id)) return false;
            var pwdClaim = principal.FindFirst("pwd")?.Value; if (string.IsNullOrEmpty(pwdClaim)) return false;

            var usuario = await _repositorio.ObtenerPorIdAsync(id, ct); if (usuario is null || !usuario.Activo) return false; if (PwdStamp(usuario.ClaveHash) != pwdClaim) return false;
            usuario.ClaveHash = _claves.Hash(nuevaContrasena); await _repositorio.ActualizarAsync(usuario, ct); return true;
        }
        catch (SecurityTokenException) { return false; } catch (ArgumentException) { return false; }
    }

    private SymmetricSecurityKey ClaveSimetrica() { var clave = _configuracion["Jwt:Key"]; if (string.IsNullOrWhiteSpace(clave)) throw new InvalidOperationException("Falta Jwt:Key."); return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(clave)); }
    private static string PwdStamp(string valor) { return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(valor ?? string.Empty))).ToLowerInvariant(); }

    private static UsuarioDto Mapear(Usuario usuario) => new()
{
    Id = usuario.Id,
    NombreUsuario = usuario.NombreUsuario,
    NombreCompleto = usuario.NombreCompleto,
    Rol = usuario.Rol.ToString(),
    Activo = usuario.Activo,
    CuadrillaId = usuario.CuadrillaId,
};
}
