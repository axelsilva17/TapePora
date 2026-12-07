using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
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
    // el "entorno" del servidor: lo uso para saber dónde está la carpeta del proyecto (y adentro, wwwroot/fotos)
    private readonly IHostEnvironment _entorno;

    public OpenRouterServicio(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuracion,
        ILogger<OpenRouterServicio> logger,
        IHostEnvironment entorno)
    {
        _httpClientFactory = httpClientFactory;
        _configuracion = configuracion;
        _logger = logger;
        _entorno = entorno;
    }

    public async Task<string?> GenerarAsync(
        string sistema,
        string usuario,
        string? imagenUrl = null,
        bool json = false,
        string? modelo = null,
        CancellationToken ct = default)
    {
           // la foto llega como "/fotos/abc.jpg", una dirección de MI compu (localhost) que la IA
        // no puede abrir porque está en internet. La convierto UNA vez (antes de probar los modelos)
        // en la imagen misma, escrita como texto base64, así la IA la recibe dentro del pedido
        imagenUrl = await PrepararImagenParaIaAsync(imagenUrl, ct);

        // armo la lista de intentos: cada uno dice QUÉ proveedor y QUÉ modelo probar, en orden.
        // (string Proveedor, string Modelo) = una tupla: dos datos juntos sin crear una clase
        var intentos = new List<(string Proveedor, string Modelo)>();

              // 1) primero Groq, porque responde mucho más rápido (solo si tengo su clave).
        // Si hay foto uso el modelo que puede ver imágenes; si no, el de texto
        if (!string.IsNullOrWhiteSpace(_configuracion["Groq:ApiKey"]))
        {
            var modeloGroq = imagenUrl is null ? _configuracion["Groq:Model"] : _configuracion["Groq:ModelVision"];
            if (!string.IsNullOrWhiteSpace(modeloGroq))
                intentos.Add(("Groq", modeloGroq));
        }

        // 2) después los modelos gratis de OpenRouter, de respaldo por si Groq falla
        // o llegó a su límite de pedidos (solo si tengo su clave)
        if (!string.IsNullOrWhiteSpace(_configuracion["OpenRouter:ApiKey"]))
        {
            foreach (var modeloOpenRouter in ObtenerModelos(modelo))
                intentos.Add(("OpenRouter", modeloOpenRouter));
        }

        // pruebo uno por uno: el primero que responde algo, gana
        foreach (var (proveedor, actual) in intentos)
        {
            try
            {
                var texto = await GenerarConModeloAsync(proveedor, actual, sistema, usuario, imagenUrl, json, ct);
                if (!string.IsNullOrWhiteSpace(texto))
                {
                    _logger.LogInformation("IA: respondió {Proveedor} con {Modelo}.", proveedor, actual);
                    return texto;
                }
            }
            // si el modelo falla o TARDA DEMASIADO, pruebo el siguiente.
            // Solo dejo pasar la cancelación si la canceló el que pidió (ct), por ejemplo si cerró la página
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning(ex, "{Proveedor} {Modelo} falló o tardó demasiado; probando el siguiente.", proveedor, actual);
            }
        }

        // no respondió ninguno (o no hay claves): el copiloto usa su respuesta fija de respaldo
        return null;
    }

    // Le manda el pedido a UN modelo de UN proveedor.
    // OpenRouter y Groq usan el mismo formato de pedido, por eso sirve el mismo código para los dos:
    // solo cambian la dirección, la clave y el tiempo límite, que leo de la configuración de cada uno
    private async Task<string?> GenerarConModeloAsync(
        string proveedor,
        string modelo,
        string sistema,
        string usuario,
        string? imagenUrl,
        bool json,
        CancellationToken ct)
    {
        // $"{proveedor}:ApiKey" se convierte en "OpenRouter:ApiKey" o en "Groq:ApiKey"
        var apiKey = _configuracion[$"{proveedor}:ApiKey"];

        // si falta la dirección en appsettings uso la de ESE proveedor (nunca mando la clave de uno al otro)
        var baseUrl = _configuracion[$"{proveedor}:BaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl))
            baseUrl = proveedor == "Groq" ? "https://api.groq.com/openai/v1" : BaseUrlPorDefecto;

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

        var timeoutSegundos = int.TryParse(_configuracion[$"{proveedor}:TiempoLimiteSegundos"], out var t) ? t : 20;
        using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        cts.CancelAfter(TimeSpan.FromSeconds(timeoutSegundos));

        using var respuesta = await cliente.SendAsync(request, cts.Token);
        var body = await respuesta.Content.ReadAsStringAsync(cts.Token);

        if (!respuesta.IsSuccessStatusCode)
        {
            _logger.LogWarning("{Proveedor} {Modelo} respondió {Status}: {Body}", proveedor, modelo, respuesta.StatusCode, body);
            return null;
        }

        return ExtraerTexto(body);
    }

    // Convierte la foto del reporte en algo que la IA pueda ver.
    // - Si ya es una dirección de internet (http/https) o ya es base64 (data:), la dejo igual.
    // - Si es una foto nuestra ("/fotos/abc.jpg"), leo el archivo de wwwroot/fotos y lo devuelvo como
    //   "data:image/jpeg;base64,...." (la imagen entera escrita como texto, así viaja dentro del JSON).
    // - Si no encuentro el archivo, devuelvo null: la IA arma el borrador solo con la descripción.
    private async Task<string?> PrepararImagenParaIaAsync(string? imagenUrl, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(imagenUrl))
            return null;

        if (imagenUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
            || imagenUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            || imagenUrl.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            return imagenUrl;

        // solo acepto fotos de nuestra carpeta /fotos/ (no cualquier ruta de la compu)
        if (!imagenUrl.StartsWith("/fotos/", StringComparison.OrdinalIgnoreCase))
            return null;

        // me quedo solo con el nombre del archivo: si alguien mandara "/fotos/../appsettings.json",
        // GetFileName devuelve "appsettings.json" y lo busco DENTRO de fotos (así no puede salir de la carpeta)
        var nombreArchivo = Path.GetFileName(imagenUrl);
        var ruta = Path.Combine(_entorno.ContentRootPath, "wwwroot", "fotos", nombreArchivo);

        if (!File.Exists(ruta))
        {
            _logger.LogWarning("No encontré la foto {Ruta}; el borrador se arma sin imagen.", ruta);
            return null;
        }

        // el tipo de imagen según la extensión (la IA necesita saber si es jpg, png o webp)
        var tipo = Path.GetExtension(ruta).ToLowerInvariant() switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => "image/jpeg", // .jpg y .jpeg
        };

        // leo los bytes de la foto y los paso a texto base64
        var bytes = await File.ReadAllBytesAsync(ruta, ct);
        return $"data:{tipo};base64,{Convert.ToBase64String(bytes)}";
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
