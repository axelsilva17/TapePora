using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.Usuarios.Entities;

public class Usuario : BaseEntity
{
    public string NombreUsuario { get; set; } = string.Empty;
    public string ClaveHash { get; set; } = string.Empty;
    public RolUsuario Rol { get; set; }
}
