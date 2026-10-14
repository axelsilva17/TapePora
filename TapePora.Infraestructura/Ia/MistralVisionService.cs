using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>Proveedor Mistral/OpenRouter. Pendiente de implementación.</summary>
public class MistralVisionService : IVisionServicio
{
    public Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
