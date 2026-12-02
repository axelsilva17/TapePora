namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Cliente de OpenRouter. Sugiere texto; no decide ni persiste.
/// </summary>
public interface IOpenRouterServicio
{
    Task<string?> GenerarAsync(
        string sistema,
        string usuario,
        string? imagenUrl = null,
        bool json = false,
        string? modelo = null,
        CancellationToken ct = default);
}
