namespace TapePora.Aplicacion.Interfaces;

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
