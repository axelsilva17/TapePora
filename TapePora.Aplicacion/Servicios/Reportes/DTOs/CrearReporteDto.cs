namespace TapePora.Aplicacion.Servicios.Reportes.DTOs;

public class CrearReporteDto
{
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }

    // la dirección escrita por el vecino; es opcional porque puede marcar solo el punto en el mapa
    public string? Direccion { get; set; }
}

public class ActualizarClasificacionReporteDto
{
    public string Nivel { get; set; } = string.Empty;
}
