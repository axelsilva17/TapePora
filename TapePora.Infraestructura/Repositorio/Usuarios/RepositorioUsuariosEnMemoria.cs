using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Infraestructura.Repositorio.Usuarios;

/// <summary>Repositorio falso para trabajar sin base de datos (spec: repositorio falso).</summary>
public class RepositorioUsuariosEnMemoria : IRepositorioUsuarios
{
    private readonly List<Usuario> _usuarios = new();

    public Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => Task.FromResult(_usuarios.FirstOrDefault(usuario => usuario.Id == id));

    public Task<Usuario?> ObtenerPorNombreUsuarioAsync(string nombreUsuario, CancellationToken ct = default)
    {
        var buscado = nombreUsuario.Trim().ToLowerInvariant();
        return Task.FromResult(_usuarios.FirstOrDefault(usuario =>
            usuario.NombreUsuario.Trim().ToLowerInvariant() == buscado));
    }

    public Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Usuario>>(_usuarios);

    public Task<int> ContarPorRolAsync(RolUsuario rol, CancellationToken ct = default)
        => Task.FromResult(_usuarios.Count(usuario => usuario.Rol == rol));

    public Task AgregarAsync(Usuario entidad, CancellationToken ct = default)
    {
        _usuarios.Add(entidad);
        return Task.CompletedTask;
    }

    public Task ActualizarAsync(Usuario entidad, CancellationToken ct = default)
    {
        var indice = _usuarios.FindIndex(usuario => usuario.Id == entidad.Id);

        if (indice >= 0)
            _usuarios[indice] = entidad;

        return Task.CompletedTask;
    }

    public Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        _usuarios.RemoveAll(usuario => usuario.Id == id);
        return Task.CompletedTask;
    }
}
