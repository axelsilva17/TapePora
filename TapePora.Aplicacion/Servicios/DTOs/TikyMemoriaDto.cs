namespace TapePora.Aplicacion.Servicios.DTOs;

/// <summary>
/// Registro de memoria Tiky. Tabla <c>TikyMemoria</c> en SQLite separado <c>tiky-memory.db</c> (no EF, no DB principal).
/// Columnas: id, title, content, type, topic_key, scope, session, created_at, updated_at.
/// </summary>
public class TikyMemoriaDto
{
    /// <summary>Identificador único. Si viene vacío en mem_save, se genera. No se inventa contenido.</summary>
    public string Id { get; set; } = string.Empty;

    /// <summary>Título corto. Requerido en mem_save.</summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>Contenido de la memoria. Requerido en mem_save.</summary>
    public string Content { get; set; } = string.Empty;

    /// <summary>Tipo libre (ej. discovery, decision, preference, pattern). No se inventa si no se pasa.</summary>
    public string? Type { get; set; }

    /// <summary>Clave estable de tema. mem_save hace upsert por topic_key (cuando no es vacío).</summary>
    public string? TopicKey { get; set; }

    /// <summary>Ámbito por COE/cuadrilla (ej. coe:..., cuadrilla:...). No se persiste info sensible sin necesidad.</summary>
    public string? Scope { get; set; }

    /// <summary>Sesión asociada. Null si no aplica.</summary>
    public string? Session { get; set; }

    /// <summary>created_at ISO-8601 UTC. Lo completa el store; se ignora en mem_save.</summary>
    public string CreatedAt { get; set; } = string.Empty;

    /// <summary>updated_at ISO-8601 UTC. Lo completa el store; se ignora en mem_save.</summary>
    public string UpdatedAt { get; set; } = string.Empty;
}
