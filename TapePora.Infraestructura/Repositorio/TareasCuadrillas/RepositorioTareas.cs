using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.TareasCuadrillas;

/// <summary>Repositorio EF Core de Tareas conectado a la base del script.</summary>
public class RepositorioTareas : IRepositorioTareas
{
    private readonly AppDbContext _context;

    // 1. Inyectamos el DbContext por constructor
    public RepositorioTareas(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Tarea?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        return await _context.Tareas.FirstOrDefaultAsync(tarea => tarea.Id == id, ct);
    }

    public async Task<IReadOnlyList<Tarea>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        return await _context.Tareas.OrderByDescending(tarea => tarea.CreatedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Tarea>> ObtenerPorCuadrillaAsync(Guid cuadrillaId, CancellationToken ct = default)
    {
        return await _context.Tareas
            .Where(tarea => tarea.CuadrillaId == cuadrillaId)
            .OrderByDescending(tarea => tarea.CreatedAt)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Tarea>> ObtenerPorReporteAsync(Guid reporteId, CancellationToken ct = default)
    {
        return await _context.Tareas
            .Where(tarea => tarea.ReporteId == reporteId)
            .OrderByDescending(tarea => tarea.CreatedAt)
            .ToListAsync(ct);
    }

    public async Task AgregarAsync(Tarea entidad, CancellationToken ct = default)
    {
        await _context.Tareas.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task ActualizarAsync(Tarea entidad, CancellationToken ct = default)
    {
        _context.Tareas.Update(entidad);
        await _context.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Guid id, CancellationToken ct = default)
    {
        var tarea = await ObtenerPorIdAsync(id, ct);
        if (tarea != null)
        {
            _context.Tareas.Remove(tarea);
            await _context.SaveChangesAsync(ct);
        }
    }
}
