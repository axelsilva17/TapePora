using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;
using TapePora.Dominio.Modulos.ZonasCortadas.Enums;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.ZonasCortadas;

/// <summary>Repositorio EF Core de ZonasCortadas conectado a la base del script.</summary>
public class RepositorioZonasCortadas : IRepositorioZonasCortadas
{
    private readonly AppDbContext _context;

    public RepositorioZonasCortadas(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ZonaCortada?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        return await _context.ZonasCortadas.FirstOrDefaultAsync(zona => zona.Id == id, ct);
    }

    public async Task<IReadOnlyList<ZonaCortada>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        return await _context.ZonasCortadas
            .OrderByDescending(zona => zona.CreatedAt)
            .ThenByDescending(zona => zona.Id)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<ZonaCortada>> ObtenerVigentesAsync(CancellationToken ct = default)
    {
        return await _context.ZonasCortadas
            .Where(zona => zona.Estado == EstadoZonaCortada.Vigente)
            .OrderByDescending(zona => zona.CreatedAt)
            .ThenByDescending(zona => zona.Id)
            .ToListAsync(ct);
    }

    public async Task AgregarAsync(ZonaCortada entidad, CancellationToken ct = default)
    {
        await _context.ZonasCortadas.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task ActualizarAsync(ZonaCortada entidad, CancellationToken ct = default)
    {
        _context.ZonasCortadas.Update(entidad);
        await _context.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var zona = await ObtenerPorIdAsync(id, ct);
        if (zona is not null)
        {
            _context.ZonasCortadas.Remove(zona);
            await _context.SaveChangesAsync(ct);
        }
    }
}
