namespace TapePora.Aplicacion.Interfaces;

public interface IServicioSemilla
{
    Task SembrarAsync(CancellationToken ct = default);
}
