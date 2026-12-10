namespace TapePora.Aplicacion.Servicios.Estadisticas.DTOs;

public class ResumenEstadisticasDto
{
    public DateTime GeneradoEn { get; set; }
    public ResumenReportesDto Reportes { get; set; } = new();
    public ResumenTareasDto Tareas { get; set; } = new();
    public ResumenZonasDto Zonas { get; set; } = new();
    public ResumenUsuariosDto Usuarios { get; set; } = new();
    public int CuadrillasActivas { get; set; }
    public IReadOnlyList<ReporteRecienteDto> UltimosReportes { get; set; } = Array.Empty<ReporteRecienteDto>();
    public IReadOnlyList<RankingCuadrillaDto> RankingCuadrillas { get; set; } = Array.Empty<RankingCuadrillaDto>();
    public IReadOnlyList<ZonaReportadaDto> ZonasMasReportadas { get; set; } = Array.Empty<ZonaReportadaDto>();
    public IReadOnlyList<TendenciaDiaDto> ReportesPorDia { get; set; } = Array.Empty<TendenciaDiaDto>();
}

public class ResumenReportesDto
{
    public int Total { get; set; }
    public int Pendientes { get; set; }
    public int Clasificados { get; set; }
    public int ConError { get; set; }
    public int SinTarea { get; set; }
    public NivelesReporteDto PorNivel { get; set; } = new();
}

public class NivelesReporteDto
{
    public int SinClasificar { get; set; }
    public int SePuedePasar { get; set; }
    public int Precaucion { get; set; }
    public int NoSePuedePasar { get; set; }
}

public class ResumenTareasDto
{
    public int Total { get; set; }
    public int Libres { get; set; }
    public int EnCamino { get; set; }
    public int Resueltas { get; set; }
    public int SinCuadrilla { get; set; }
}

public class ResumenZonasDto
{
    public int Vigentes { get; set; }
    public int Levantadas { get; set; }
}

public class ResumenUsuariosDto
{
    public int Total { get; set; }
    public int Activos { get; set; }
    public int Personas { get; set; }
    public int OperadoresCoe { get; set; }
    public int Cuadrillas { get; set; }
    public int Administradores { get; set; }
}

public class ReporteRecienteDto
{
    public Guid Id { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public string Nivel { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>Cuadrilla con su cantidad de tareas resueltas, para el ranking del panel.</summary>
public class RankingCuadrillaDto
{
    public string Nombre { get; set; } = string.Empty;
    public int Resueltas { get; set; }
}

/// <summary>Zona cortada con su cantidad de reportes asociados, para el ranking del panel.</summary>
public class ZonaReportadaDto
{
    public string Descripcion { get; set; } = string.Empty;
    public int Reportes { get; set; }
}

/// <summary>Cantidad de reportes creados en un día (fecha ya expresada en hora local del COE).</summary>
public class TendenciaDiaDto
{
    public DateTime Fecha { get; set; }
    public int Reportes { get; set; }
}
