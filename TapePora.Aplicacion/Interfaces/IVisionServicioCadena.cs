namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Contrato de la cadena de proveedores de IA (Strategy/Adapter).
/// </summary>
public interface IVisionServicioCadena
{
    Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default);
}
