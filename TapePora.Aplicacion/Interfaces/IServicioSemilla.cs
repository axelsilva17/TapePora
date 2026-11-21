namespace TapePora.Aplicacion.Interfaces;

/// <summary>Carga inicial de datos del sistema.</summary>
public interface IServicioSemilla
{
    Task SembrarAsync(CancellationToken ct = default);
}
