namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

public class ResumenSituacionDto
{
    public int Total { get; set; }
    public int Criticos { get; set; }
    public int UltimaHora { get; set; }
    public string Texto { get; set; } = string.Empty;
    public DateTime Desde { get; set; }
    public DateTime Hasta { get; set; }
}
