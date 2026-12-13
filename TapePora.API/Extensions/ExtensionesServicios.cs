using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using TapePora.API.Servicios;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Copiloto;
using TapePora.Aplicacion.Servicios.Estadisticas;
using TapePora.Aplicacion.Servicios.Mapa;
using TapePora.Aplicacion.Servicios.Reportes;
using TapePora.Aplicacion.Servicios.Sincronizacion;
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
        servicios.AddScoped<ICuadrillasServicio, CuadrillasServicio>();
        servicios.AddScoped<IUsuariosServicio, UsuariosServicio>();
        servicios.AddScoped<IEstadisticasServicio, EstadisticasServicio>();
        servicios.AddScoped<IServicioAutenticacion, ServicioAutenticacion>();
                // el copiloto del COE: cuando alguien pida ICopilotoServicio, le doy un CopilotoServicio
        servicios.AddScoped<ICopilotoServicio, CopilotoServicio>();

        // mapa público: arma los puntos de estado de calle para el invitado
        servicios.AddScoped<IMapaServicio, MapaServicio>();

        // paneles en vivo: un solo endpoint liviano en lugar de pollear los listados completos
        servicios.AddScoped<ISincronizacionServicio, SincronizacionServicio>();

        return servicios;
    }

    /// <summary>Configura la emisión y validación de JWT, leído desde la cookie de sesión.</summary>
    public static IServiceCollection AgregarAutenticacionJwt(this IServiceCollection servicios, IConfiguration configuracion)
    {
        var clave = configuracion["Jwt:Key"];

        if (string.IsNullOrWhiteSpace(clave))
            throw new InvalidOperationException("Falta la clave de firma JWT (Jwt:Key).");

        var claveSimetrica = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(clave));

        servicios.AddScoped<IServicioTokenJwt, ServicioTokenJwt>();

        servicios
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(opciones =>
            {
                opciones.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = configuracion["Jwt:Issuer"],
                    ValidateAudience = true,
                    ValidAudience = configuracion["Jwt:Audience"],
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = claveSimetrica,
                    RoleClaimType = System.Security.Claims.ClaimTypes.Role,
                    ClockSkew = TimeSpan.FromMinutes(1),
                };

                opciones.Events = new JwtBearerEvents
                {
                    OnMessageReceived = contexto =>
                    {
                        if (string.IsNullOrEmpty(contexto.Token))
                            contexto.Token = contexto.Request.Cookies["tapepora.token"];

                        return Task.CompletedTask;
                    },
                };
            });

        servicios.AddAuthorization(opciones =>
        {
            opciones.AddPolicy("SoloAdministrador", politica =>
                politica.RequireAuthenticatedUser().RequireRole("Administrador"));

            opciones.AddPolicy("CoeOAdministrador", politica =>
                politica.RequireAuthenticatedUser().RequireRole("OperadorCoe", "Administrador"));

            opciones.AddPolicy("SoloCuadrilla", politica =>
                politica.RequireAuthenticatedUser().RequireRole("Cuadrilla"));

            opciones.FallbackPolicy = new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build();
        });

        return servicios;
    }
}
