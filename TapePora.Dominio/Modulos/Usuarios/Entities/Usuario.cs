using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.Usuarios.Entities;

public class Usuario : BaseEntity
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string ClaveHash { get; set; } = string.Empty;
    public RolUsuario Rol { get; set; }

public string? NombreCompleto { get; set; }
public bool Activo { get; set; } = true;
    // la cuadrilla a la que pertenece (solo para usuarios con rol Cuadrilla).
    // Guid? = puede ser null, porque un vecino o un operador no pertenecen a ninguna cuadrilla.
    // En el script es la columna id_cuadrillas, y si el rol es Cuadrilla es OBLIGATORIA
    public Guid? CuadrillaId { get; set; }

    // turno que eligió al ingresar (S9). null = nunca eligió; se usa para la preselección del
    // login y para resolver la ventana del parte. FK lógica a Turnos (sin constraint: si el
    // turno quedó obsoleto simplemente se ignora y manda el reloj).
    public Guid? TurnoElegidoId { get; set; }
}
