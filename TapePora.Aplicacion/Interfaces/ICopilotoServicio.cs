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

    // redacta el parte del turno (solo lectura): números, zonas y tareas de las últimas N horas.
    Task<ParteTurnoDto> RedactarParteTurnoAsync(int horas = 8, CancellationToken ct = default);

    // propone pares de reportes que podrían ser el mismo hecho, fuera de la regla de 50 m / 2 h.
    Task<IReadOnlyList<ParSimilarDto>> DetectarParesSimilaresAsync(double metros = 300, int horas = 6, CancellationToken ct = default);

    // prioridades del turno: lista y orden por reglas; la IA solo redacta `motivo`, sin persistir.
    Task<IReadOnlyList<PrioridadTurnoDto>> ObtenerPrioridadesTurnoAsync(CancellationToken ct = default);
}