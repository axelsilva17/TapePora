using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Reportes;
using TapePora.Aplicacion.Servicios.TareasCuadrillas;
using TapePora.Aplicacion.Servicios.Usuarios;
using TapePora.Aplicacion.Servicios.ZonasCortadas;

namespace TapePora.API.Extensions;

/// <summary>Registro de dependencias de la capa de presentación (API).</summary>
public static class ExtensionesServicios
{
    /// <summary>Registra los servicios de aplicación.</summary>
    public static IServiceCollection AgregarServiciosAplicacion(this IServiceCollection servicios)
    {
        servicios.AddScoped<IReportesServicio, ReportesServicio>();
        servicios.AddScoped<IZonasServicio, ZonasServicio>();
        servicios.AddScoped<ITareasServicio, TareasServicio>();
        servicios.AddScoped<IUsuariosServicio, UsuariosServicio>();
        servicios.AddScoped<IServicioAutenticacion, ServicioAutenticacion>();

        return servicios;
    }

    /// <summary>
    /// Configura autenticación y autorización con JWT (esquema Bearer). Solo validación:
    /// la emisión de tokens todavía no está implementada.
    /// </summary>
    public static IServiceCollection AgregarAutenticacionJwt(this IServiceCollection servicios, IConfiguration configuracion)
    {
        var clave = configuracion["Jwt:Key"];
        var emisor = configuracion["Jwt:Issuer"];
        var audiencia = configuracion["Jwt:Audience"];

        servicios
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(opciones =>
            {
                opciones.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = emisor,
                    ValidateAudience = true,
                    ValidAudience = audiencia,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromMinutes(1),

                    // Sin clave configurada no se arma la clave simétrica: su constructor exige al menos un byte.
                    ValidateIssuerSigningKey = !string.IsNullOrWhiteSpace(clave),
                    IssuerSigningKey = string.IsNullOrWhiteSpace(clave)
                        ? null
                        : new SymmetricSecurityKey(Encoding.UTF8.GetBytes(clave))
                };
            });

        servicios.AddAuthorization();

        return servicios;
    }
}
