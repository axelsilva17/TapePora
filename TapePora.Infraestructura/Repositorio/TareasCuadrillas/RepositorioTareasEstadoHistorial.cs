using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.TareasCuadrillas;

/// <summary>Repositorio EF Core del historial append-only de estados de tareas.</summary>
public class RepositorioTareasEstadoHistorial : IRepositorioTareasEstadoHistorial
{
    private readonly AppDbContext _context;

    // 1. Inyectamos el DbContext por constructor
    public RepositorioTareasEstadoHistorial(AppDbContext context)
    {
        _context = context;
    }

    public async Task AgregarAsync(TareaEstadoHistorial entidad, CancellationToken ct = default)
    {
        await _context.TareasEstadoHistorial.AddAsync(entidad, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<TareaEstadoHistorial>> ObtenerPorTareaAsync(Guid tareaId, CancellationToken ct = default)
    {
        return await _context.TareasEstadoHistorial
            .Where(registro => registro.TareaId == tareaId)
            .OrderBy(registro => registro.CambiadoEn)
            .ToListAsync(ct);
    }
}
