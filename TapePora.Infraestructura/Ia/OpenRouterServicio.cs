using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>
/// Cliente minimalista de OpenRouter (chat completions) con fallback de modelos.
/// </summary>
public class OpenRouterServicio : IOpenRouterServicio
{
    private const string BaseUrlPorDefecto = "https://openrouter.ai/api/v1";
    private const string ModeloPorDefecto = "openrouter/free";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuracion;
    private readonly ILogger<OpenRouterServicio> _logger;

    public OpenRouterServicio(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuracion,
        ILogger<OpenRouterServicio> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuracion = configuracion;
        _logger = logger;
    }

    public async Task<string?> GenerarAsync(
        string sistema,
        string usuario,
        string? imagenUrl = null,
        bool json = false,
        string? modelo = null,
        CancellationToken ct = default)
    {
        var apiKey = _configuracion["OpenRouter:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogDebug("OpenRouter no configurado (OpenRouter:ApiKey vacía); fallback manual.");
            return null;
        }

        var modelos = ObtenerModelos(modelo);
        foreach (var actual in modelos)
        {
            try
            {
                var texto = await GenerarConModeloAsync(apiKey, actual, sistema, usuario, imagenUrl, json, ct);
                if (!string.IsNullOrWhiteSpace(texto))
                    return texto;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(ex, "Modelo OpenRouter {Modelo} falló; probando el siguiente.", actual);
            }
        }

        return null;
    }

    private async Task<string?> GenerarConModeloAsync(
        string apiKey,
        string modelo,
        string sistema,
        string usuario,
        string? imagenUrl,
        bool json,
        CancellationToken ct)
    {
        var baseUrl = _configuracion["OpenRouter:BaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl))
            baseUrl = BaseUrlPorDefecto;

        var mensajes = new JsonArray
        {
            new JsonObject { ["role"] = "system", ["content"] = sistema },
            new JsonObject { ["role"] = "user", ["content"] = CrearContenido(usuario, imagenUrl) },
        };

        var cuerpo = new JsonObject
        {
            ["model"] = modelo,
            ["messages"] = mensajes,
            ["temperature"] = 0.2,
            ["max_tokens"] = 600,
        };

        if (json)
            cuerpo["response_format"] = new JsonObject { ["type"] = "json_object" };

        var cliente = _httpClientFactory.CreateClient("OpenRouter");
        using var request = new HttpRequestMessage(HttpMethod.Post, baseUrl.TrimEnd('/') + "/chat/completions");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = new StringContent(cuerpo.ToJsonString(), Encoding.UTF8, "application/json");

        var timeoutSegundos = int.TryParse(_configuracion["OpenRouter:TiempoLimiteSegundos"], out var t) ? t : 20;
        using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        cts.CancelAfter(TimeSpan.FromSeconds(timeoutSegundos));

        using var respuesta = await cliente.SendAsync(request, cts.Token);
        var body = await respuesta.Content.ReadAsStringAsync(cts.Token);

        if (!respuesta.IsSuccessStatusCode)
        {
            _logger.LogWarning("OpenRouter {Modelo} respondió {Status}: {Body}", modelo, respuesta.StatusCode, body);
            return null;
        }

        return ExtraerTexto(body);
    }

    private static JsonNode CrearContenido(string usuario, string? imagenUrl)
    {
        if (string.IsNullOrWhiteSpace(imagenUrl))
            return JsonValue.Create(usuario)!;

        var partes = new JsonArray
        {
            new JsonObject { ["type"] = "text", ["text"] = usuario },
            new JsonObject
            {
                ["type"] = "image_url",
                ["image_url"] = new JsonObject { ["url"] = imagenUrl },
            },
        };

        return partes;
    }

    private static string? ExtraerTexto(string body)
    {
        using var doc = JsonDocument.Parse(body);
        var root = doc.RootElement;
        if (!root.TryGetProperty("choices", out var choices) || choices.ValueKind != JsonValueKind.Array || choices.GetArrayLength() == 0)
            return null;

        var mensaje = choices[0].TryGetProperty("message", out var m) ? m : default;
        if (mensaje.ValueKind != JsonValueKind.Object || !mensaje.TryGetProperty("content", out var contenido))
            return null;

        if (contenido.ValueKind == JsonValueKind.String)
            return contenido.GetString();

        if (contenido.ValueKind == JsonValueKind.Array)
        {
            var sb = new StringBuilder();
            foreach (var parte in contenido.EnumerateArray())
            {
                if (parte.TryGetProperty("text", out var t) && t.ValueKind == JsonValueKind.String)
                    sb.Append(t.GetString());
            }

            return sb.ToString();
        }

        return null;
    }

    private IReadOnlyList<string> ObtenerModelos(string? modeloPedido)
    {
        var lista = new List<string>();

        void Agregar(string? valor)
        {
            if (string.IsNullOrWhiteSpace(valor))
                return;

            foreach (var pieza in valor.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                if (!lista.Contains(pieza, StringComparer.OrdinalIgnoreCase))
                    lista.Add(pieza);
            }
        }

        Agregar(modeloPedido);
        Agregar(_configuracion["OpenRouter:Model"]);
        Agregar(_configuracion["OpenRouter:Modelo"]);

        foreach (var hijo in _configuracion.GetSection("OpenRouter:Models").GetChildren())
            Agregar(hijo.Value);

        foreach (var hijo in _configuracion.GetSection("OpenRouter:Modelos").GetChildren())
            Agregar(hijo.Value);

        Agregar(_configuracion["OpenRouter:Models"]);
        Agregar(_configuracion["OpenRouter:Modelos"]);

        if (lista.Count == 0)
            lista.Add(ModeloPorDefecto);

        if (!lista.Contains(ModeloPorDefecto, StringComparer.OrdinalIgnoreCase))
            lista.Add(ModeloPorDefecto);

        return lista;
    }
}
