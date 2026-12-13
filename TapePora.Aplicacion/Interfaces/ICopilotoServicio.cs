using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.DTOs;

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
    // S4ter: se reutiliza el resumen cacheado mientras la firma de contadores no cambie y tenga menos
    // de 30 minutos; dos requests con la misma firma nueva comparten una sola llamada al proveedor.
    // `forzar` (refresh manual) saltea el cacheado y sigue esperando un vuelo ya en curso. Un error
    // del proveedor no se cachea: se comporta como la llamada en vivo de siempre.
    Task<ResumenSituacionDto> ResumirSituacionAsync(int minutos = 60, string? zona = null, bool forzar = false, CancellationToken ct = default);

    // redacta el parte del turno (solo lectura): números, zonas y tareas de las últimas N horas.
    // S9: `usuarioId` resuelve el turno elegido al ingresar (si contiene ahora); sin él, el reloj.
    Task<ParteTurnoDto> RedactarParteTurnoAsync(int horas = 8, Guid? usuarioId = null, CancellationToken ct = default);

    // S10: parte del turno anterior completo (relevo). null = sin turno anterior (la UI muestra el normal).
    Task<ParteTurnoDto?> RedactarParteRelevoAsync(Guid? usuarioId = null, CancellationToken ct = default);

    // S9: estado de turnos para el paso de login (opciones activas + turno del reloj + elección del usuario).
    Task<TurnoEstadoDto> ObtenerEstadoTurnoAsync(Guid? usuarioId, CancellationToken ct = default);

    // S9: persiste el turno elegido por el usuario al ingresar. false = turno inválido.
    Task<bool> GuardarTurnoElegidoAsync(Guid usuarioId, Guid turnoId, CancellationToken ct = default);

    // propone pares de reportes que podrían ser el mismo hecho, fuera de la regla de 50 m / 2 h.
    Task<IReadOnlyList<ParSimilarDto>> DetectarParesSimilaresAsync(double metros = 300, int horas = 6, CancellationToken ct = default);

    // prioridades del turno: lista y orden por reglas; la IA solo redacta `motivo`, sin persistir.
    // Devuelve `PrioridadesTurnoRespuesta`: lista SIN reordenar + memoria Tiky recuperada (memoriaUsada/memoriaCount).
    Task<PrioridadesTurnoRespuesta> ObtenerPrioridadesTurnoAsync(CancellationToken ct = default);

    // memoria Tiky persistida (SQLite separado tiky-memory.db, no EF, no DB principal): mem_save + mem_search.
    // Fallback sin memoria: mem_save -> null, mem_search -> vacío. No reordena nada. No toca rutas ni auth.
    Task<TikyMemoriaDto?> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default);

    Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = 10,
        CancellationToken ct = default);
}