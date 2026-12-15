using TapePora.Dominio.Modulos.ZonasCortadas.Enums;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.ZonasCortadas.Entities;

public class ZonaCortada : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }

    // La geometría de la cuadra cortada: la resuelve el backend UNA sola vez al crear la zona
    // (ICuadrasServicio) y la guarda acá. Así el mapa dibuja la calle sin volver a preguntarle
    // a OpenStreetMap cada vez que alguien abre el mapa.
    // null = la zona todavía no tiene geometría (Overpass no respondió, o es una fila vieja):
    // el mapa cae al respaldo /api/mapa/cuadra.
    public string? NombreCalle { get; set; }

    // Puntos de la cuadra de una esquina a la otra, cada uno [latitud, longitud] (formato Leaflet)
    public List<double[]>? Puntos { get; set; }

    public EstadoZonaCortada Estado { get; set; } = EstadoZonaCortada.Vigente;

    // creador de la zona: el script lo exige NOT NULL
    public Guid IdUsuarios { get; set; }

    // quién la levantó y cuándo; quedan NULL mientras la zona sigue vigente
    public Guid? IdUsuariosLevantadoPor { get; set; }
    public DateTime? LevantadoEn { get; set; }
}