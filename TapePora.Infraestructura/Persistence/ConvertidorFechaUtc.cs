using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TapePora.Infraestructura.Persistence;

// Convertidor para las fechas (DateTime) que se guardan y se leen de SQL Server.
// Problema que arregla: todas las fechas se guardan en hora UTC (DateTime.UtcNow / SYSUTCDATETIME()),
// pero SQL Server no guarda "de qué zona horaria es" la fecha. Entonces EF la leía como "sin zona"
// (DateTimeKind.Unspecified), la API la mandaba sin la "Z" del final (ej: "2026-12-01T01:28:00")
// y el navegador creía que ya era hora argentina: se veía todo 3 horas adelantado.
// Con este convertidor, al LEER le aviso a C# que la fecha es UTC, la API la manda con "Z"
// (ej: "2026-12-01T01:28:00Z") y el navegador la pasa solo a hora argentina (22:28).
public class ConvertidorFechaUtc : ValueConverter<DateTime, DateTime>
{
    public ConvertidorFechaUtc()
        : base(
            // al GUARDAR: si la fecha viene en hora local la paso a UTC; si ya es UTC la dejo igual
            fecha => fecha.Kind == DateTimeKind.Local ? fecha.ToUniversalTime() : fecha,
            // al LEER: la fecha de la base YA está en UTC, solo le pongo la "etiqueta" de UTC
            fecha => DateTime.SpecifyKind(fecha, DateTimeKind.Utc))
    {
    }
}
