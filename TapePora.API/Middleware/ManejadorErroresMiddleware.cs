using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace TapePora.API.Middleware;

/// <summary>
/// Atrapa cualquier excepción no controlada de la pipeline y responde 500 con un
/// ProblemDetails genérico, sin exponer mensajes internos ni stack traces (ni en
/// desarrollo). El detalle completo queda en el log del servidor.
/// </summary>
public class ManejadorErroresMiddleware
{
    private readonly RequestDelegate _siguiente;
    private readonly ILogger<ManejadorErroresMiddleware> _logger;

    public ManejadorErroresMiddleware(
        RequestDelegate siguiente,
        ILogger<ManejadorErroresMiddleware> logger)
    {
        _siguiente = siguiente;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext contexto)
    {
        try
        {
            await _siguiente(contexto);
        }
        catch (Exception ex)
        {
            // si la respuesta ya empezó a escribirse no se puede reemplazar: solo relanzamos
            if (contexto.Response.HasStarted)
                throw;

            _logger.LogError(
                ex,
                "Error no controlado al procesar {Metodo} {Ruta}",
                contexto.Request.Method,
                contexto.Request.Path);

            contexto.Response.Clear();
            contexto.Response.StatusCode = StatusCodes.Status500InternalServerError;
            contexto.Response.ContentType = "application/problem+json";

            var problema = new ProblemDetails
            {
                Title = "Error interno del servidor",
                Status = StatusCodes.Status500InternalServerError,
            };

            var json = JsonSerializer.Serialize(problema);
            await contexto.Response.WriteAsync(json);
        }
    }
}
