using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.Reportes;

/// <summary>Repositorio EF Core del módulo Reportes conectado a SQL Server.</summary>
public class RepositorioReportes : IRepositorioReportes
{
    private readonly AppDbContext _context;

    // 1. Inyectamos el DbContext por constructor
    public RepositorioReportes(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Reporte?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        return await _context.Reportes.FirstOrDefaultAsync(r => r.Id == id, ct);
    }

    public async Task<IReadOnlyList<Reporte>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        // orden de llegada: el primero en llegar aparece primero
        return await _context.Reportes
            .OrderBy(r => r.CreatedAt)
            .ThenBy(r => r.Id)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Reporte>> ObtenerPorUsuarioAsync(Guid usuarioId, CancellationToken ct = default)
    {
        return await _context.Reportes
            .Where(r => r.IdUsuarios == usuarioId)
            .OrderBy(r => r.CreatedAt)
            .ThenBy(r => r.Id)
            .ToListAsync(ct);
    }

    public async Task AgregarAsync(Reporte entidad, CancellationToken ct = default)
    {
        await _context.Reportes.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task ActualizarAsync(Reporte entidad, CancellationToken ct = default)
    {
        _context.Reportes.Update(entidad);
        await _context.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var reporte = await ObtenerPorIdAsync(id, ct);
        if (reporte != null)
        {
            _context.Reportes.Remove(reporte);
            await _context.SaveChangesAsync(ct);
        }
    }
}