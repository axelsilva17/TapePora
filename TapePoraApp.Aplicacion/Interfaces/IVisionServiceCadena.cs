namespace TapePoraApp.Aplicacion.Interfaces;

/// <summary>
/// Contrato de la cadena de proveedores de IA (Strategy/Adapter).
/// </summary>
public interface IVisionServiceCadena
{
    Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default);
}
