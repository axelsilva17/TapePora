using TapePora.Aplicacion.Servicios.Copiloto.DTOs;

namespace TapePora.Aplicacion.Interfaces;

// Contrato del "copiloto" del COE: ayuda al operador con sugerencias, pero NUNCA decide solo.
public interface ICopilotoServicio
{
    // busca reportes que parecen ser del mismo problema (cerca en distancia y en tiempo)
    Task<IReadOnlyList<GrupoDuplicadosDto>> DetectarDuplicadosAsync(CancellationToken ct = default);

    // sugiere crear una zona cortada oficial; el COE confirma/crea.
    Task<IReadOnlyList<ZonaCortadaSugeridaDto>> SugerirZonaCortadaAsync(CancellationToken ct = default);

    // sugiere título/instrucciones/prioridad para una tarea; el COE revisa antes de asignar.
    Task<BorradorTareaDto> ArmarBorradorTareaAsync(Guid reporteId, CancellationToken ct = default);

    // resume la situación reciente para el tablero del COE.
    Task<ResumenSituacionDto> ResumirSituacionAsync(int minutos = 60, string? zona = null, CancellationToken ct = default);
}