namespace TapePora.Aplicacion.Servicios.Mapa.DTOs;

/// <summary>
/// Punto del mapa público: dónde está la calle y cómo está, nada más.
/// No lleva id, foto, comentario, dirección ni autor: el invitado no ve el reporte.
/// </summary>
public class PuntoMapaPublicoDto
{
    public double Lat { get; set; }
    public double Lng { get; set; }

    /// <summary>Semáforo ya resuelto: "SePuedePasar", "Precaucion" o "NoSePuedePasar".</summary>
    public string Nivel { get; set; } = string.Empty;
}
