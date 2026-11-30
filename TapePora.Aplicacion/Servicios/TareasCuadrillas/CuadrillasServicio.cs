using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

namespace TapePora.Aplicacion.Servicios.TareasCuadrillas;

public class CuadrillasServicio : ICuadrillasServicio
{
    private readonly IRepositorioCuadrillas _cuadrillas;

    public CuadrillasServicio(IRepositorioCuadrillas cuadrillas)
    {
        _cuadrillas = cuadrillas;
    }

    public async Task<IReadOnlyList<CuadrillaDto>> ObtenerActivasAsync(CancellationToken ct = default)
    {
        var cuadrillas = await _cuadrillas.ObtenerActivasAsync(ct);

        return cuadrillas.Select(cuadrilla => new CuadrillaDto
        {
            Id = cuadrilla.Id,
            Nombre = cuadrilla.Nombre,
            Activa = cuadrilla.Activa,
        }).ToList();
    }
}
