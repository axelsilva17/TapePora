namespace TapePora.Aplicacion.Servicios.Sincronizacion.DTOs;

public class PanelSincronizacionDto
{
    public DateTime GeneradoEn { get; set; }

    public IReadOnlyList<ReportePanelDto> Reportes { get; set; } = Array.Empty<ReportePanelDto>();

    public IReadOnlyList<TareaPanelDto> Tareas { get; set; } = Array.Empty<TareaPanelDto>();

    public ContadoresPanelDto? Contadores { get; set; }
}

public class ReportePanelDto
{
    public Guid Id { get; set; }

    // arrival position over all reports (1 = oldest, same number the COE list shows today)
    public int Numero { get; set; }

    public string Descripcion { get; set; } = string.Empty;

    public string? FotoUrl { get; set; }

    public string Estado { get; set; } = string.Empty;

    public double Lat { get; set; }

    public double Lng { get; set; }

    public string Nivel { get; set; } = string.Empty;

    public string? Direccion { get; set; }

    public DateTime CreatedAt { get; set; }

    // highest-ranked task of the report: Resuelto > EnCamino > Libre
    public Guid? TareaId { get; set; }

    public string? TareaEstado { get; set; }

    public Guid? ZonaCortadaId { get; set; }
}

public class TareaPanelDto
{
    public Guid Id { get; set; }

    public Guid ReporteId { get; set; }

    // same global arrival number as the report list
    public int? ReporteNumero { get; set; }

    public string ReporteEstado { get; set; } = string.Empty;

    public string Descripcion { get; set; } = string.Empty;

    public string? Instrucciones { get; set; }

    public Guid? CuadrillaId { get; set; }

    public string? CuadrillaNombre { get; set; }

    public Guid? ZonaCortadaId { get; set; }

    public string Estado { get; set; } = string.Empty;

    public Guid? IdUsuarios { get; set; }

    public DateTime? AsignadaEn { get; set; }

    public DateTime CreatedAt { get; set; }
}

public class ContadoresPanelDto
{
    public DateTime GeneradoEn { get; set; }
    public ContadoresReportesPanelDto Reportes { get; set; } = new();

    public ContadoresTareasPanelDto Tareas { get; set; } = new();

    public ContadoresZonasPanelDto Zonas { get; set; } = new();

    public ContadoresUsuariosPanelDto Usuarios { get; set; } = new();

    public int CuadrillasActivas { get; set; }

    public IReadOnlyList<ReporteRecientePanelDto> UltimosReportes { get; set; } = Array.Empty<ReporteRecientePanelDto>();

    public IReadOnlyList<RankingCuadrillaPanelDto> RankingCuadrillas { get; set; } = Array.Empty<RankingCuadrillaPanelDto>();

    public IReadOnlyList<ZonaReportadaPanelDto> ZonasMasReportadas { get; set; } = Array.Empty<ZonaReportadaPanelDto>();

    public IReadOnlyList<TendenciaDiaPanelDto> ReportesPorDia { get; set; } = Array.Empty<TendenciaDiaPanelDto>();
}

public class ContadoresReportesPanelDto
{
    public int Total { get; set; }

    public int Pendientes { get; set; }

    public int Clasificados { get; set; }

    public int ConError { get; set; }

    public int SinTarea { get; set; }

    public NivelesReportePanelDto PorNivel { get; set; } = new();
}

public class NivelesReportePanelDto
{
    public int SinClasificar { get; set; }

    public int SePuedePasar { get; set; }

    public int Precaucion { get; set; }

    public int NoSePuedePasar { get; set; }
}

public class ContadoresTareasPanelDto
{
    public int Total { get; set; }

    public int Libres { get; set; }

    public int EnCamino { get; set; }

    public int Resueltas { get; set; }

    // pending assignment: no cuadrilla yet and not resolved
    public int SinCuadrilla { get; set; }
}

public class ContadoresZonasPanelDto
{
    public int Vigentes { get; set; }

    public int Levantadas { get; set; }
}

public class ContadoresUsuariosPanelDto
{
    public int Total { get; set; }

    public int Activos { get; set; }

    public int Personas { get; set; }

    public int OperadoresCoe { get; set; }

    public int Cuadrillas { get; set; }

    public int Administradores { get; set; }
}

public class ReporteRecientePanelDto
{
    public Guid Id { get; set; }

    public string Descripcion { get; set; } = string.Empty;

    public string Estado { get; set; } = string.Empty;

    public string Nivel { get; set; } = string.Empty;

    public string? Direccion { get; set; }

    public DateTime CreatedAt { get; set; }
}

public class RankingCuadrillaPanelDto
{
    public string Nombre { get; set; } = string.Empty;

    public int Resueltas { get; set; }
}

public class ZonaReportadaPanelDto
{
    public string Descripcion { get; set; } = string.Empty;

    public int Reportes { get; set; }
}

public class TendenciaDiaPanelDto
{
    public DateTime Fecha { get; set; }

    public int Reportes { get; set; }
}
