namespace TapePora.Aplicacion.Servicios.DTOs;

public sealed class ParadaVisitaDto
{
    public Guid ReporteId { get; set; }

    public Guid TareaId { get; set; }

    public int Orden { get; set; }

    public string? NombreCalle { get; set; }

    public bool Visitado { get; set; }
}

public sealed class OrdenVisitaDto
{
    public Guid CuadrillaId { get; set; }

    public string Turno { get; set; } = string.Empty;

    public IReadOnlyList<ParadaVisitaDto> Paradas { get; set; } = Array.Empty<ParadaVisitaDto>();
}

public sealed class MarcarParadaVisitadaDto
{
    public Guid CuadrillaId { get; set; }

    public string Turno { get; set; } = string.Empty;

    public Guid ReporteId { get; set; }

    public Guid TareaId { get; set; }

    public bool Visitado { get; set; } = true;
}
