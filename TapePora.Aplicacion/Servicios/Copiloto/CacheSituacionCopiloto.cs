using System.Globalization;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Servicios.Copiloto;

/// <summary>
/// Result of one situation generation. <paramref name="Cacheable"/> is false when the model answered
/// nothing and the summary carries the rule-based text: that is today's fallback, so it must not be
/// frozen for 30 minutes and the next request has to try the provider again.
/// </summary>
public readonly record struct GeneratedSummary(ResumenSituacionDto Summary, bool Cacheable);

/// <summary>
/// In-process cache that sits in front of <see cref="ICopilotoServicio.ResumirSituacionAsync"/>
/// (S4ter): while the situation signature does not change and the stored summary is younger than
/// <see cref="MaxAge"/>, requests are answered from here instead of calling the external model.
/// The state is process-wide on purpose: the copilot service is registered per request (scoped), so
/// the cache has to outlive the request that filled it to be shared by every open COE session.
/// Nothing here changes the copilot's role, prompts or functions; only a repeated call whose
/// result would be identical is avoided.
/// </summary>
public static class CacheSituacionCopiloto
{
    /// <summary>A stored summary is reused only while it is younger than this (S4bis/S4ter).</summary>
    public static readonly TimeSpan MaxAge = TimeSpan.FromMinutes(30);

    // single lock for the entry and the in-flight map: both are decided together under it
    private static readonly object Gate = new();

    // one slot is enough: the panel keeps a single situation, so a new signature replaces the old one
    private static Entry? _entry;

    // one flight per signature: every concurrent request with the same signature awaits this task
    private static readonly Dictionary<string, TaskCompletionSource<ResumenSituacionDto>> InFlight =
        new(StringComparer.Ordinal);

    private sealed record Entry(string Signature, DateTime GeneratedAtUtc, ResumenSituacionDto Summary);

    /// <summary>
    /// Builds the cache key out of the stable counters only (total reports, reports per state,
    /// reports per level, reports without a task, tasks per state, tasks without a cuadrilla,
    /// vigentes/levantadas zones, active cuadrillas) plus the two request parameters that change the
    /// answer. Deliberately excluded: anything time-relative ("última hora", per-day trend, the
    /// moment the counters were read), which would make the key miss on every single request.
    /// </summary>
    public static string BuildSignature(ContadoresPanelDto counters, int minutos, string? zona)
    {
        var reports = counters.Reportes;
        var levels = reports.PorNivel;
        var tasks = counters.Tareas;
        var zones = counters.Zonas;

        return FormattableString.Invariant($"minutos={minutos};zona={zona ?? "-"};reportes={reports.Total};pendientes={reports.Pendientes};clasificados={reports.Clasificados};conError={reports.ConError};sinTarea={reports.SinTarea};nivelSinClasificar={levels.SinClasificar};nivelSePuedePasar={levels.SePuedePasar};nivelPrecaucion={levels.Precaucion};nivelNoSePuedePasar={levels.NoSePuedePasar};tareas={tasks.Total};libres={tasks.Libres};enCamino={tasks.EnCamino};resueltas={tasks.Resueltas};sinCuadrilla={tasks.SinCuadrilla};zonasVigentes={zones.Vigentes};zonasLevantadas={zones.Levantadas};cuadrillasActivas={counters.CuadrillasActivas}");
    }

    /// <summary>
    /// Returns the stored summary for <paramref name="signature"/> when it is still valid, otherwise
    /// runs <paramref name="generate"/> exactly once for every concurrent request of that signature
    /// (single flight). Only a generation the provider actually answered is stored.
    /// <paramref name="force"/> skips the stored entry (manual refresh) but still joins a flight that
    /// is already running, so a refresh never duplicates a call that is in progress.
    /// </summary>
    public static async Task<ResumenSituacionDto> GetOrCreateAsync(
        string signature,
        bool force,
        Func<CancellationToken, Task<GeneratedSummary>> generate,
        CancellationToken ct = default)
    {
        TaskCompletionSource<ResumenSituacionDto> flight;
        var leader = false;

        lock (Gate)
        {
            if (!force
                && _entry is { } entry
                && string.Equals(entry.Signature, signature, StringComparison.Ordinal)
                && DateTime.UtcNow - entry.GeneratedAtUtc < MaxAge)
            {
                return Copiar(entry.Summary);
            }

            if (!InFlight.TryGetValue(signature, out var existing))
            {
                existing = new TaskCompletionSource<ResumenSituacionDto>(TaskCreationOptions.RunContinuationsAsynchronously);
                InFlight[signature] = existing;
                leader = true;
            }

            flight = existing;
        }

        // the request that registered the flight performs the provider call, outside the lock
        if (leader)
            _ = RunFlightAsync(signature, flight, generate);

        // each caller keeps its own cancellation: one aborted panel must not cancel the shared flight
        return await flight.Task.WaitAsync(ct);
    }

    /// <summary>
    /// Runs the provider call of one signature. The flight is not bound to the cancellation token of
    /// the request that started it, because its result belongs to every waiter and to the next
    /// requests; each inner call keeps its own limit (provider timeout, database command timeout).
    /// A failure is never cached and neither is a summary the model did not answer: the flight faults
    /// (every waiter sees the same error the live call would produce today) or carries the rule-based
    /// text, and the next request starts a new flight against the provider.
    /// </summary>
    private static async Task RunFlightAsync(
        string signature,
        TaskCompletionSource<ResumenSituacionDto> flight,
        Func<CancellationToken, Task<GeneratedSummary>> generate)
    {
        try
        {
            var generated = await generate(CancellationToken.None);

            // stored and published under the same lock: no request can start a second flight for
            // this signature between "entry stored" and "flight finished"
            lock (Gate)
            {
                if (generated.Cacheable)
                    _entry = new Entry(signature, DateTime.UtcNow, Copiar(generated.Summary));

                InFlight.Remove(signature);
                // RunContinuationsAsynchronously: no waiter continues while we hold the lock
                flight.SetResult(generated.Summary);
            }
        }
        catch (Exception ex)
        {
            lock (Gate)
            {
                InFlight.Remove(signature);
                flight.SetException(ex);
            }

            // stays observed even when every waiter aborted before the failure arrived
            _ = flight.Task.Exception;
        }
    }

    /// <summary>
    /// Hands every caller its own instance: the cached DTO is shared state, and a consumer that
    /// mutates a property (or the memories list) must not be able to corrupt another response.
    /// </summary>
    private static ResumenSituacionDto Copiar(ResumenSituacionDto origen) => new()
    {
        Total = origen.Total,
        Criticos = origen.Criticos,
        UltimaHora = origen.UltimaHora,
        Texto = origen.Texto,
        Desde = origen.Desde,
        Hasta = origen.Hasta,
        Memorias = origen.Memorias.ToArray(),
    };
}
