using System.Text.Json;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TapePora.Infraestructura.Persistence;

// Los puntos de una cuadra (cada uno [latitud, longitud], como los usa Leaflet) se guardan
// como JSON en UNA columna: son pocos por zona, siempre se leen enteros y así no hace falta
// una tabla aparte de puntos.
public sealed class ConvertidorPuntos : ValueConverter<List<double[]>?, string?>
{
    public ConvertidorPuntos()
        : base(
            puntos => JsonSerializer.Serialize(puntos),
            json => json == null ? null : JsonSerializer.Deserialize<List<double[]>>(json))
    {
    }
}
