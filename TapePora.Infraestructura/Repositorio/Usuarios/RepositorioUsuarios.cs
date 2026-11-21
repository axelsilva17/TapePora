using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.Usuarios;

/// <summary>Repositorio EF Core de usuarios conectado a la base de datos configurada.</summary>
public class RepositorioUsuarios : IRepositorioUsuarios
{
    private readonly AppDbContext _context;

    public RepositorioUsuarios(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
        => await _context.Usuarios.FirstOrDefaultAsync(usuario => usuario.Id == id, ct);

    public async Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(CancellationToken ct = default)
        => await _context.Usuarios.AsNoTracking().ToListAsync(ct);

    public async Task<Usuario?> ObtenerPorNombreUsuarioAsync(string nombreUsuario, CancellationToken ct = default)
        => await _context.Usuarios.AsNoTracking()
            .SingleOrDefaultAsync(usuario =>
                usuario.NombreUsuario == nombreUsuario.Trim().ToLowerInvariant(), ct);

    public async Task<int> ContarPorRolAsync(RolUsuario rol, CancellationToken ct = default)
        => await _context.Usuarios.AsNoTracking()
            .CountAsync(usuario => usuario.Rol == rol, ct);

    public async Task AgregarAsync(Usuario entidad, CancellationToken ct = default)
    {
        await _context.Usuarios.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task ActualizarAsync(Usuario entidad, CancellationToken ct = default)
    {
        _context.Usuarios.Update(entidad);
        await _context.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var usuario = await ObtenerPorIdAsync(id, ct);
        if (usuario is not null)
        {
            _context.Usuarios.Remove(usuario);
            await _context.SaveChangesAsync(ct);
        }
    }
}
