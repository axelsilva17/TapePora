using TapePoraApp.Dominio.Modulos.TareasCuadrillas.Enums;
using TapePoraApp.Dominio.Shared;

namespace TapePoraApp.Dominio.Modulos.TareasCuadrillas.Entities;

public class Tarea : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
    public Guid? ReporteId { get; set; }
    public Guid? CuadrillaId { get; set; }
    public EstadoTarea Estado { get; set; } = EstadoTarea.Libre;
}
