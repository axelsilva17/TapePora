using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.Turnos.Entities;

/// <summary>
/// Definición de horario de turno del COE (mañana/tarde/noche). Es horario fijo, no una
/// instancia por fecha: el turno actual se calcula con el reloj. Sin relación a usuario
/// (el roster de guardia es una feature aparte, ver S7).
/// </summary>
public class Turno : BaseEntity
{
    // Descripción corta: "Mañana", "Tarde", "Noche".
    public string Nombre { get; set; } = string.Empty;

    // Inicio y fin en hora local del COE (UTC-3).
    public TimeSpan HoraInicio { get; set; }
    public TimeSpan HoraFin { get; set; }

    // false = el turno existe pero no se usa para calcular el turno actual.
    public bool Activo { get; set; } = true;

    // Gate del aprendizaje automático: última vez que Tiky aprendió en este turno.
    // Null = todavía no aprendió. Se marca DESPUÉS de aprender (si falla la IA se reintenta
    // en el mismo turno; el upsert por topic_key hace inocuo un doble fuego).
    public DateTime? UltimoAprendizajeEnUtc { get; set; }

    // Offset fijo del COE: Argentina no aplica horario de verano desde 2009.
    public const int OffsetHorasCoe = -3;

    /// <summary>
    /// Inicio en UTC del turno que contiene a <paramref name="ahoraUtc"/>, o null si esa hora
    /// no cae dentro de este turno. Maneja turnos que cruzan la medianoche (23:00–07:00).
    /// </summary>
    public DateTime? InicioUtcPara(DateTime ahoraUtc)
    {
        var local = ahoraUtc.AddHours(OffsetHorasCoe);
        var hora = local.TimeOfDay;
        var hoy = local.Date;

        DateTime inicioLocal;
        if (HoraInicio < HoraFin)
        {
            // turno dentro del mismo día: [inicio, fin)
            if (hora < HoraInicio || hora >= HoraFin)
                return null;
            inicioLocal = hoy + HoraInicio;
        }
        else if (HoraInicio > HoraFin)
        {
            // cruza medianoche: [inicio, 24:00) y después [00:00, fin)
            if (hora >= HoraInicio)
                inicioLocal = hoy + HoraInicio;
            else if (hora < HoraFin)
                inicioLocal = hoy.AddDays(-1) + HoraInicio;
            else
                return null;
        }
        else
        {
            return null; // inicio == fin: turno inválido, no se considera
        }

        // de hora local a UTC (local = UTC - 3)
        return inicioLocal.AddHours(-OffsetHorasCoe);
    }
}
