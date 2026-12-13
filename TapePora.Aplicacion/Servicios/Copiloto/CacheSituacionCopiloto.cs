using System.Globalization;
using TapePora.Aplicacion.Servicios.Copiloto.DTOs;
using TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

namespace TapePora.Aplicacion.Servicios.Copiloto;

public readonly record struct GeneratedSummary(ResumenSituacionDto Summary, bool Cacheable);

public static class CacheSituacionCopiloto
{
    public static readonly TimeSpan MaxAge = TimeSpan.FromMinutes(30);

    // single lock for the entry and the in-flight map: both are decided together under it
    private static readonly object Gate = new();

    // one slot is enough: the panel keeps a single situation, so a new signature replaces the old one
    private static Entry? _entry;

    // one flight per signature: every concurrent request with the same signature awaits this task
    private static readonly Dictionary<string, TaskCompletionSource<ResumenSituacionDto>> InFlight =
        new(StringComparer.Ordinal);

    private sealed record Entry(string Signature, DateTime GeneratedAtUtc, ResumenSituacionDto Summary);

    public static string BuildSignature(ContadoresPanelDto counters, int minutos, string? zona)
    {
        var reports = counters.Reportes;
        var levels = reports.PorNivel;
        var tasks = counters.Tareas;
        var zones = counters.Zonas;

        return FormattableString.Invariant($"minutos={minutos};zona={zona ?? "-"};reportes={reports.Total};pendientes={reports.Pendientes};clasificados={reports.Clasificados};conError={reports.ConError};sinTarea={reports.SinTarea};nivelSinClasificar={levels.SinClasificar};nivelSePuedePasar={levels.SePuedePasar};nivelPrecaucion={levels.Precaucion};nivelNoSePuedePasar={levels.NoSePuedePasar};tareas={tasks.Total};libres={tasks.Libres};enCamino={tasks.EnCamino};resueltas={tasks.Resueltas};sinCuadrilla={tasks.SinCuadrilla};zonasVigentes={zones.Vigentes};zonasLevantadas={zones.Levantadas};cuadrillasActivas={counters.CuadrillasActivas}");
    }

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
