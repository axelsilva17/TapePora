using TapePora.Dominio.Modulos.Reportes.Enums;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.Reportes.Entities;

public class Reporte : BaseEntity
{
    public string Descripcion { get; set; } = string.Empty;
    public string? FotoUrl { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public EstadoReporte Estado { get; set; } = EstadoReporte.Pendiente;

    // quién lo clasificó (el proveedor de IA ganador) y las marcas de tiempo del clasificador.
    // Son columnas escalares: no hay navegación a ProveedoresIa ni a Usuarios.
    public Guid? IdProveedoresIa { get; set; }
    public DateTime? ClasificadoEn { get; set; }
    public DateTime? UltimoIntentoEn { get; set; }

    // el autor del reporte; NULL cuando no hay usuario autenticado asociado
    public Guid? IdUsuarios { get; set; }

    // zona oficial asociada, cuando el COE confirma el corte; NULL = todavía sin zona
    public Guid? ZonaCortadaId { get; set; }
    
    // el nivel del semáforo que le pone la IA (o el operador si lo corrige).
    // Arranca en SinClasificar porque al crear el reporte todavía nadie lo clasificó
    public NivelClasificacion Nivel { get; set; } = NivelClasificacion.SinClasificar;

    // la dirección escrita (ej: "JUNIN 1200, Capital, Corrientes"), para mostrarla en las listas.
    // Es string? (puede ser null) porque el vecino puede marcar el punto en el mapa sin escribir dirección
    public string? Direccion { get; set; }

    // navegación 1:N: un reporte puede originar muchas tareas de cuadrilla
    public ICollection<Tarea> Tareas { get; set; } = new List<Tarea>();
}