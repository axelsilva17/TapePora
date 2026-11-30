using TapePora.Aplicacion.Servicios.TareasCuadrillas.DTOs;

namespace TapePora.Aplicacion.Interfaces;

public interface ICuadrillasServicio
{
    Task<IReadOnlyList<CuadrillaDto>> ObtenerActivasAsync(CancellationToken ct = default);
}
