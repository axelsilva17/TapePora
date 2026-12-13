namespace TapePora.Aplicacion.Servicios.DTOs;

public class TikyMemoriaDto
{
    public string Id { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string Content { get; set; } = string.Empty;

    public string? Type { get; set; }

    public string? TopicKey { get; set; }

    public string? Scope { get; set; }

    public string? Session { get; set; }

    public string CreatedAt { get; set; } = string.Empty;

    public string UpdatedAt { get; set; } = string.Empty;
}
