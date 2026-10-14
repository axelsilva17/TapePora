using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>Cadena ordenada: Gemini -> Groq -> Mistral/OpenRouter -> manual.</summary>
public class CadenaVisionService : IVisionServiceCadena
{
    private readonly IReadOnlyList<IVisionService> _proveedores;

    public CadenaVisionService(IReadOnlyList<IVisionService> proveedores)
    {
        _proveedores = proveedores;
    }

    public Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
