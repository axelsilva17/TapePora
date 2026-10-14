using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>Proveedor Gemini. Pendiente de implementación.</summary>
public class GeminiVisionService : IVisionServicio
{
    public Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
