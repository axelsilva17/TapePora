using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>Proveedor Groq. Pendiente de implementación.</summary>
public class GroqVisionService : IVisionServicio
{
    public Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
