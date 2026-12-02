using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Mapa.DTOs;
using TapePora.Dominio.Modulos.Reportes.Enums;

namespace TapePora.Aplicacion.Servicios.Mapa;

public class MapaServicio : IMapaServicio
{
    private readonly IRepositorioReportes _repositorio;

    public MapaServicio(IRepositorioReportes repositorio)
    {
        _repositorio = repositorio;
    }

    public async Task<IReadOnlyList<PuntoMapaPublicoDto>> ObtenerPuntosPublicosAsync(CancellationToken ct = default)
    {
        var reportes = await _repositorio.ObtenerTodosAsync(ct);

        // Solo lo clasificado: un reporte "SinClasificar" no dice nada sobre si se puede
        // pasar, y el invitado no tiene por qué ver la cola de trabajo del COE.
        return reportes
            .Where(reporte => reporte.Nivel != NivelClasificacion.SinClasificar)
            .Select(reporte => new PuntoMapaPublicoDto
            {
                Lat = reporte.Lat,
                Lng = reporte.Lng,
                Nivel = reporte.Nivel.ToString(),
            })
            .ToList();
    }
}
