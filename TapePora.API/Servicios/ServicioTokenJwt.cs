using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;

namespace TapePora.API.Servicios;

/// <summary>Firma tokens JWT con la identidad y el rol del usuario.</summary>
public class ServicioTokenJwt : IServicioTokenJwt
{
    private const int MinutosVigencia = 60;

    private readonly IConfiguration _configuracion;

    public ServicioTokenJwt(IConfiguration configuracion)
    {
        _configuracion = configuracion;
    }

    public (string Token, DateTimeOffset Expira) Crear(UsuarioDto usuario)
    {
        var expira = DateTimeOffset.UtcNow.AddMinutes(MinutosVigencia);
        var clave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuracion["Jwt:Key"]!));
        var credenciales = new SigningCredentials(clave, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new Claim(ClaimTypes.Name, usuario.NombreUsuario),
            new Claim(ClaimTypes.Role, usuario.Rol),
        };

        var token = new JwtSecurityToken(
            issuer: _configuracion["Jwt:Issuer"],
            audience: _configuracion["Jwt:Audience"],
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expira.UtcDateTime,
            signingCredentials: credenciales);

        return (new JwtSecurityTokenHandler().WriteToken(token), expira);
    }
}
