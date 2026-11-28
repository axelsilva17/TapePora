using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.TareasCuadrillas;

/// <summary>Repositorio EF Core de Cuadrillas conectado a la base del script.</summary>
public class RepositorioCuadrillas : IRepositorioCuadrillas
{
    private readonly AppDbContext _context;

    // 1. Inyectamos el DbContext por constructor
    public RepositorioCuadrillas(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Cuadrilla?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        return await _context.Cuadrillas.FirstOrDefaultAsync(cuadrilla => cuadrilla.Id == id, ct);
    }

    public async Task<IReadOnlyList<Cuadrilla>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        return await _context.Cuadrillas.OrderBy(cuadrilla => cuadrilla.Nombre).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Cuadrilla>> ObtenerActivasAsync(CancellationToken ct = default)
    {
        return await _context.Cuadrillas
            .Where(cuadrilla => cuadrilla.Activa)
            .OrderBy(cuadrilla => cuadrilla.Nombre)
            .ToListAsync(ct);
    }

    public async Task AgregarAsync(Cuadrilla entidad, CancellationToken ct = default)
    {
        await _context.Cuadrillas.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task ActualizarAsync(Cuadrilla entidad, CancellationToken ct = default)
    {
        _context.Cuadrillas.Update(entidad);
        await _context.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var cuadrilla = await ObtenerPorIdAsync(id, ct);
        if (cuadrilla != null)
        {
            _context.Cuadrillas.Remove(cuadrilla);
            await _context.SaveChangesAsync(ct);
        }
    }
}
