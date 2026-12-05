using TapePora.Aplicacion.Servicios.Mapa.DTOs;

namespace TapePora.Aplicacion.Interfaces;

// Contrato para encontrar la cuadra de una calle a partir de un punto del mapa.
// La interfaz va en Aplicacion y la clase que habla con OpenStreetMap va en Infraestructura
// (igual que IOpenRouterServicio): así, si mañana cambiamos de servicio de mapas, solo cambia esa clase
public interface ICuadrasServicio
{
    // devuelve la cuadra más cercana al punto, o null si no encontró ninguna calle cerca
    Task<CuadraDto?> ObtenerCuadraAsync(double lat, double lng, CancellationToken ct = default);
}