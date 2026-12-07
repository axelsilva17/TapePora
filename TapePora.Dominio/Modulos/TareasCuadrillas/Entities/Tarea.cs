using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

public class Tarea : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;

    // instrucciones opcionales que el COE deja para la cuadrilla (NVARCHAR(1000) en el script)
    public string? Instrucciones { get; set; }

    // toda tarea nace de un reporte: el script exige id_reportes NOT NULL
    public Guid ReporteId { get; set; }

    // NULL = todavía sin asignar; tampoco hay navegación, solo el escalar del script
    public Guid? CuadrillaId { get; set; }

    // corte asociado, si aplica
    public Guid? ZonaCortadaId { get; set; }

    public EstadoTarea Estado { get; set; } = EstadoTarea.Libre;

    // quién asignó la tarea (no el integrado que la trabaja)
    public Guid? IdUsuarios { get; set; }

    public DateTime? AsignadaEn { get; set; }

    // navegaciones 1:N: la tarea pertenece a un reporte y (opcionalmente) a una cuadrilla
    public Reporte? Reporte { get; set; }
    public Cuadrilla? Cuadrilla { get; set; }
}
