using TapePoraApp.Aplicacion.Interfaces;

namespace TapePoraApp.Infraestructura.Ia;

public class MistralVisionService : IVisionService
{
    public Task<string?> ClassifyAsync(string photoUrl, CancellationToken ct = default)
        => throw new NotImplementedException();
}
