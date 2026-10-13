namespace TapePoraApp.Aplicacion.Interfaces;

/// <summary>
/// Contrato para clasificación de fotos de reportes (Strategy/Adapter).
/// Proveedores encadenados: Gemini -> Groq -> Mistral/OpenRouter -> manual.
/// </summary>
public interface IVisionService
{
    Task<string?> ClassifyAsync(string photoUrl, CancellationToken ct = default);
}