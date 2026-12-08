using Microsoft.EntityFrameworkCore;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Turnos.Entities;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Repositorio.Turnos;

public class RepositorioTurnos : IRepositorioTurnos
{
    private readonly AppDbContext _context;

    public RepositorioTurnos(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<Turno>> ObtenerActivosAsync(CancellationToken ct = default)
        => await _context.Turnos
            .Where(turno => turno.Activo)
            .OrderBy(turno => turno.HoraInicio)
            .ToListAsync(ct);

    public async Task MarcarAprendizajeAsync(Guid turnoId, DateTime enUtc, CancellationToken ct = default)
    {
        var turno = await _context.Turnos.FirstOrDefaultAsync(t => t.Id == turnoId, ct);
        if (turno is null)
            return;

        turno.UltimoAprendizajeEnUtc = enUtc;
        await _context.SaveChangesAsync(ct);
    }

    public async Task<Guid?> ObtenerTurnoElegidoAsync(Guid usuarioId, CancellationToken ct = default)
        => await _context.Usuarios
            .Where(usuario => usuario.Id == usuarioId)
            .Select(usuario => usuario.TurnoElegidoId)
            .FirstOrDefaultAsync(ct);

    public async Task<bool> GuardarTurnoElegidoAsync(Guid usuarioId, Guid turnoId, CancellationToken ct = default)
    {
        // sólo turnos activos: una elección vieja de un turno dado de baja no sirve
        if (!await _context.Turnos.AnyAsync(turno => turno.Id == turnoId && turno.Activo, ct))
            return false;

        var usuario = await _context.Usuarios.FirstOrDefaultAsync(u => u.Id == usuarioId, ct);
        if (usuario is null)
            return false;

        usuario.TurnoElegidoId = turnoId;
        await _context.SaveChangesAsync(ct);
        return true;
    }
}
