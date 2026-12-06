using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Mapa.DTOs;

namespace TapePora.Infraestructura.Mapa;

// Busca en OpenStreetMap (servicio "Overpass") las calles alrededor de una zona cortada
// y recorta la CUADRA donde está, para dibujarla en el mapa en lugar de un círculo.
// Así el conductor que entra como invitado ve qué cuadra está cortada y puede desviarse.
public class CuadrasOverpassServicio : ICuadrasServicio
{
    // servidores gratis de OpenStreetMap ("Overpass") para consultar calles.
    // Son públicos y a veces alguno está caído o saturado (responde 502/504),
    // así que los pruebo EN ORDEN hasta que uno conteste (igual que la lista de modelos de OpenRouter)
    private static readonly string[] UrlsOverpass =
    {
        "https://overpass-api.de/api/interpreter",
        "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass.private.coffee/api/interpreter",
    };
    // busco calles a menos de 150 metros del punto (alcanza para encontrar la calle y sus esquinas)
    private const int RadioBusquedaMetros = 150;
    // si la calle más cercana está a más de 60 metros, no la marco (sería otra calle, no la de la zona)
    private const double DistanciaMaximaMetros = 60;

    // "memoria" de cuadras ya buscadas: la clave es el punto (ej: "-27.46772,-58.83559").
    // static = la comparten todos los pedidos mientras la API está prendida.
    // ConcurrentDictionary = un Dictionary que aguanta varios pedidos a la vez sin romperse
    private static readonly ConcurrentDictionary<string, CuadraDto?> Memoria = new();

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<CuadrasOverpassServicio> _logger;

    public CuadrasOverpassServicio(IHttpClientFactory httpClientFactory, ILogger<CuadrasOverpassServicio> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    // Una calle como la devuelve OpenStreetMap: su nombre, los ids de sus puntos ("nodos")
    // y las coordenadas de cada punto. record = una clase chiquita solo para guardar datos
    private record Calle(string? Nombre, long[] Nodos, (double Lat, double Lng)[] Puntos);

    public async Task<CuadraDto?> ObtenerCuadraAsync(double lat, double lng, CancellationToken ct = default)
    {
        // armo la clave con 5 decimales y con punto (InvariantCulture), así siempre es igual
        var clave = string.Create(CultureInfo.InvariantCulture, $"{lat:F5},{lng:F5}");

        // si ya la busqué antes, la devuelvo al instante (OpenStreetMap puede tardar 30 segundos)
        if (Memoria.TryGetValue(clave, out var guardada))
            return guardada;

        var calles = await BuscarCallesAsync(lat, lng, ct);

        // null = OpenStreetMap falló: NO lo guardo en memoria, así la próxima vez lo vuelve a intentar
        if (calles is null)
            return null;

        var cuadra = RecortarCuadra(calles, lat, lng);
        Memoria[clave] = cuadra;
        return cuadra;
    }

    // Le pregunta a OpenStreetMap qué calles hay cerca del punto.
    // Devuelve la lista de calles, o null si el servicio falló o tardó demasiado
    private async Task<List<Calle>?> BuscarCallesAsync(double lat, double lng, CancellationToken ct)
    {
        // los números van con punto decimal (InvariantCulture): en español C# pondría coma y Overpass no entiende
        var latTexto = lat.ToString(CultureInfo.InvariantCulture);
        var lngTexto = lng.ToString(CultureInfo.InvariantCulture);

        // la consulta en el idioma de Overpass: "calles (way) a menos de 150 m de este punto,
        // que sean de estos tipos (avenidas, calles de barrio, peatonales...), con su forma (out geom)"
        var consulta =
            "[out:json][timeout:30];" +
            $"way(around:{RadioBusquedaMetros},{latTexto},{lngTexto})" +
            "[highway~\"^(primary|secondary|tertiary|residential|unclassified|living_street|trunk|pedestrian)$\"];" +
            "out geom;";

        // pruebo cada servidor; el primero que conteste bien gana
        foreach (var url in UrlsOverpass)
        {
            var calles = await ConsultarServidorAsync(url, consulta, ct);
            if (calles is not null)
                return calles;
        }

        // ninguno contestó: devuelvo null (el mapa deja el círculo y la próxima vez se reintenta)
        return null;
    }

    // Manda la consulta a UN servidor de Overpass y lee las calles.
    // Devuelve null si ese servidor falló o tardó demasiado (así se prueba el siguiente)
    private async Task<List<Calle>?> ConsultarServidorAsync(string url, string consulta, CancellationToken ct)
    {
        var cliente = _httpClientFactory.CreateClient("Overpass");

        try
        {
            // le doy como máximo 30 segundos a cada servidor (son gratis y a veces están lentos)
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(30));

            // Overpass recibe la consulta como un formulario con el campo "data"
            using var formulario = new FormUrlEncodedContent(new Dictionary<string, string> { ["data"] = consulta });
            using var respuesta = await cliente.PostAsync(url, formulario, cts.Token);

            if (!respuesta.IsSuccessStatusCode)
            {
                _logger.LogWarning("Overpass {Url} respondió {Estado}; pruebo el siguiente", url, respuesta.StatusCode);
                return null;
            }

            // leo el JSON de la respuesta
            await using var contenido = await respuesta.Content.ReadAsStreamAsync(cts.Token);
            using var documento = await JsonDocument.ParseAsync(contenido, cancellationToken: cts.Token);

            var calles = new List<Calle>();

            // "elements" = la lista de calles que encontró
            foreach (var elemento in documento.RootElement.GetProperty("elements").EnumerateArray())
            {
                // si le falta la lista de nodos o la forma, la salteo
                if (!elemento.TryGetProperty("nodes", out var nodos) || !elemento.TryGetProperty("geometry", out var forma))
                    continue;

                // el nombre está en "tags" → "name" (algunas calles no tienen)
                string? nombre = elemento.TryGetProperty("tags", out var tags) && tags.TryGetProperty("name", out var n)
                    ? n.GetString()
                    : null;

                var ids = nodos.EnumerateArray().Select(x => x.GetInt64()).ToArray();
                var puntos = forma.EnumerateArray()
                    .Select(p => (p.GetProperty("lat").GetDouble(), p.GetProperty("lon").GetDouble()))
                    .ToArray();

                // cada nodo tiene que tener su coordenada; y una calle necesita al menos 2 puntos
                if (ids.Length == puntos.Length && ids.Length >= 2)
                    calles.Add(new Calle(nombre, ids, puntos));
            }

            return calles;
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            // se cortó internet, el servidor tardó más de 30 s, o vino algo raro: no rompo la API
            _logger.LogWarning(ex, "Overpass {Url} no respondió; pruebo el siguiente", url);
            return null;
        }
    }

    // Recorta la cuadra: busco el tramo de calle más cercano al punto y desde ahí
    // avanzo para los dos lados hasta encontrar una ESQUINA (un nodo que comparten 2 calles).
    //
    //    esquina          esquina          esquina
    //  ──────●────────────────●─────✖──────────●──────   ← una calle (lista de puntos)
    //                          └────────────────┘
    //                            la cuadra = entre las dos esquinas más cercanas a la zona (✖)
    private static CuadraDto? RecortarCuadra(List<Calle> calles, double lat, double lng)
    {
        if (calles.Count == 0)
            return null;

        // 1) cuento en cuántas calles aparece cada nodo: si aparece en 2 o más, es una esquina.
        //    Distinct() = una calle que pasa dos veces por el mismo nodo (una rotonda) cuenta una sola vez
        var usos = new Dictionary<long, int>();
        foreach (var calle in calles)
            foreach (var id in calle.Nodos.Distinct())
                usos[id] = usos.GetValueOrDefault(id) + 1;

        bool EsEsquina(long id) => usos[id] >= 2;

        // 2) busco el tramo (el pedacito entre dos puntos seguidos) más cercano a la zona
        Calle? calleElegida = null;
        var tramoElegido = -1;
        var distanciaMinima = double.MaxValue;

        foreach (var calle in calles)
        {
            for (var i = 0; i < calle.Puntos.Length - 1; i++)
            {
                var distancia = DistanciaAlTramoEnMetros(lat, lng, calle.Puntos[i], calle.Puntos[i + 1]);
                if (distancia < distanciaMinima)
                {
                    distanciaMinima = distancia;
                    calleElegida = calle;
                    tramoElegido = i;
                }
            }
        }

        // si la calle más cercana está muy lejos, no marco nada (el mapa deja el círculo)
        if (calleElegida is null || distanciaMinima > DistanciaMaximaMetros)
            return null;

        // 3) desde el tramo elegido camino hacia atrás hasta una esquina (o el principio de la calle)...
        var inicio = tramoElegido;
        while (inicio > 0 && !EsEsquina(calleElegida.Nodos[inicio]))
            inicio--;

        // ...y hacia adelante hasta la otra esquina (o el final de la calle)
        var fin = tramoElegido + 1;
        while (fin < calleElegida.Nodos.Length - 1 && !EsEsquina(calleElegida.Nodos[fin]))
            fin++;

        // 4) la cuadra son los puntos entre esas dos esquinas, como [latitud, longitud] para Leaflet.
        //    [inicio..(fin + 1)] = "del índice inicio hasta fin incluido" (rango de C#)
        return new CuadraDto
        {
            Calle = calleElegida.Nombre,
            Puntos = calleElegida.Puntos[inicio..(fin + 1)]
                .Select(p => new[] { p.Lat, p.Lng })
                .ToList(),
        };
    }

    // Distancia en metros desde el punto (lat, lng) hasta el tramo de calle que va de "a" a "b".
    // Como son distancias chicas (una cuadra), paso todo a metros en un plano alrededor del punto:
    // 1 grado de latitud ≈ 110.540 m y 1 grado de longitud ≈ 111.320 m × cos(latitud)
    private static double DistanciaAlTramoEnMetros(double lat, double lng, (double Lat, double Lng) a, (double Lat, double Lng) b)
    {
        var metrosPorGradoLat = 110_540.0;
        var metrosPorGradoLng = 111_320.0 * Math.Cos(lat * Math.PI / 180);

        // el punto de la zona queda en (0, 0); a y b, en metros respecto de él
        var ax = (a.Lng - lng) * metrosPorGradoLng;
        var ay = (a.Lat - lat) * metrosPorGradoLat;
        var bx = (b.Lng - lng) * metrosPorGradoLng;
        var by = (b.Lat - lat) * metrosPorGradoLat;

        // busco el punto del tramo más cercano a (0, 0): t va de 0 (en "a") a 1 (en "b")
        var dx = bx - ax;
        var dy = by - ay;
        var largoAlCuadrado = dx * dx + dy * dy;
        var t = largoAlCuadrado == 0 ? 0 : Math.Clamp((-ax * dx - ay * dy) / largoAlCuadrado, 0, 1);

        var cx = ax + t * dx;
        var cy = ay + t * dy;
        return Math.Sqrt(cx * cx + cy * cy);
    }
}
