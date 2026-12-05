namespace TapePora.Aplicacion.Servicios.Mapa.DTOs;

// La cuadra de una calle, para dibujarla en el mapa en lugar del círculo de la zona cortada.
// Así el conductor que entra como invitado ve QUÉ cuadra está cortada y puede desviarse.
public class CuadraDto
{
    // el nombre de la calle (ej: "Córdoba"); puede venir null si en OpenStreetMap no tiene nombre
    public string? Calle { get; set; }

    // los puntos de la cuadra, de una esquina a la otra.
    // Cada punto es un array de 2 números: [latitud, longitud] (justo el formato que usa Leaflet)
    public List<double[]> Puntos { get; set; } = new();
}