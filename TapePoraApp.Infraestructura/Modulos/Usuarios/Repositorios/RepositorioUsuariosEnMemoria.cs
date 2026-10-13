using TapePoraApp.Aplicacion.Modulos.Usuarios.Interfaces;
using TapePoraApp.Dominio.Modulos.Usuarios.Entities;

namespace TapePoraApp.Infraestructura.Modulos.Usuarios.Repositorios;

public class RepositorioUsuariosEnMemoria : IRepositorioUsuarios
{
    private readonly List<Usuario> _usuarios = new();

    public Usuario? ObtenerPorId(Guid id) => _usuarios.FirstOrDefault(u => u.Id == id);
    public IReadOnlyList<Usuario> ObtenerTodos() => _usuarios;
    public void Agregar(Usuario entidad) => _usuarios.Add(entidad);
}
