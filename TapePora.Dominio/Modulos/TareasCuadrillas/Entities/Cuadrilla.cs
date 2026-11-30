using TapePora.Dominio.Shared;

namespace TapePora.Dominio.Modulos.TareasCuadrillas.Entities;

public class Cuadrilla : BaseEntity
{
    public string Nombre { get; set; } = string.Empty;

    // responsable de la cuadrilla; se resuelve como escalar, sin navegación a Usuarios
    public Guid? IdUsuarios { get; set; }

    public bool Activa { get; set; } = true;
}
