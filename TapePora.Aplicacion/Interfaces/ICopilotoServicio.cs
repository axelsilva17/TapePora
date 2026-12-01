using TapePora.Aplicacion.Servicios.Copiloto.DTOs;

namespace TapePora.Aplicacion.Interfaces;

// Contrato del "copiloto" del COE: ayuda al operador con sugerencias, pero NUNCA decide solo.
// Por ahora tiene una sola función; después le vamos a sumar el resumen y el borrador de tarea.
public interface ICopilotoServicio
{
    // busca reportes que parecen ser del mismo problema (cerca en distancia y en tiempo)
    Task<IReadOnlyList<GrupoDuplicadosDto>> DetectarDuplicadosAsync(CancellationToken ct = default);
}