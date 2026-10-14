namespace TapePora.Aplicacion.Interfaces;

/// <summary>
/// Contrato para clasificación de fotos de reportes (Strategy/Adapter).
/// Proveedores encadenados: Gemini -> Groq -> Mistral/OpenRouter -> manual.
/// </summary>
public interface IVisionServicio
{
    Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default);
}
