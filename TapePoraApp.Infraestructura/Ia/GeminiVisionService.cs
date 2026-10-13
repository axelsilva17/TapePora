using TapePoraApp.Aplicacion.Interfaces;

namespace TapePoraApp.Infraestructura.Ia;

public class GeminiVisionService : IVisionService
{
    public Task<string?> ClassifyAsync(string photoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
