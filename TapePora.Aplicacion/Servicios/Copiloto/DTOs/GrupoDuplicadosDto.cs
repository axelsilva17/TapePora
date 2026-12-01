// traigo ReporteDto para reusarlo: cada grupo tiene una lista de reportes "completos"
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Un grupo de reportes que PARECEN ser del mismo problema (cerca en distancia y en tiempo).
// El copiloto solo los agrupa para que el COE no vea "ruido": NO borra ni decide nada.
public class GrupoDuplicadosDto
{
    // los reportes del grupo (siempre 2 o más), ordenados del más viejo al más nuevo
    public List<ReporteDto> Reportes { get; set; } = new();

    // dónde está el grupo: uso las coordenadas del PRIMER reporte que llegó
    public double Lat { get; set; }
    public double Lng { get; set; }

    // entre qué horas llegaron (ej: "entre las 14:05 y las 15:20")
    public DateTime Desde { get; set; }
    public DateTime Hasta { get; set; }

    // un texto listo para mostrar, ej: "4 reportes parecen del mismo lugar"
    public string Mensaje { get; set; } = string.Empty;
}