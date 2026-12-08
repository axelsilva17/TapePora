namespace TapePora.Aplicacion.Servicios.Copiloto.DTOs;

// Recuerdo Tiky listo para mostrar en la gota ("Recuerdos de Tiky").
// Proyecta TikyMemoriaDto a lo mínimo que el COE ve en un chip.
public class MemoriaRecuerdoDto
{
    // Título corto de la memoria.
    public string Titulo { get; set; } = string.Empty;

    // Contenido en español claro, una a dos oraciones.
    public string Contenido { get; set; } = string.Empty;

    // Tipo libre (aprendizaje, discovery, decision, preference, pattern). Null si no viene.
    public string? Tipo { get; set; }

    // Clave estable usada por mem_save para el upsert; null si no se registró.
    public string? TopicKey { get; set; }

    // updated_at ISO-8601 UTC de la memoria; vacío si no viene. Para mostrar "hace X".
    public string Actualizado { get; set; } = string.Empty;
}
