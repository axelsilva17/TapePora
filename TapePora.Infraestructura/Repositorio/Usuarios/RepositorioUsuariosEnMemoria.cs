using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Usuarios.Entities;

namespace TapePora.Infraestructura.Repositorio.Usuarios;

public class RepositorioUsuariosEnMemoria : IRepositorioUsuarios
{
    private readonly List<Usuario> _usuarios = new();

    public Usuario? ObtenerPorId(Guid id) => _usuarios.FirstOrDefault(u => u.Id == id);
    public IReadOnlyList<Usuario> ObtenerTodos() => _usuarios;
    public void Agregar(Usuario entidad) => _usuarios.Add(entidad);
}
