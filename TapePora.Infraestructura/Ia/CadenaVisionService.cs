using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Ia;

/// <summary>Cadena ordenada: Gemini -> Groq -> Mistral/OpenRouter -> manual.</summary>
public class CadenaVisionService : IVisionServicioCadena
{
    private readonly IReadOnlyList<IVisionServicio> _proveedores;

    public CadenaVisionService(IReadOnlyList<IVisionServicio> proveedores)
    {
        _proveedores = proveedores;
    }

    public Task<string?> ClasificarAsync(string fotoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
