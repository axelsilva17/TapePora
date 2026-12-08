using TapePora.Dominio.Modulos.Turnos.Entities;

namespace TapePora.Aplicacion.Interfaces;

// Turnos del COE (horarios fijos). El turno actual lo calcula el dominio con el reloj
// (Turno.InicioUtcPara); este repositorio sólo expone los activos y el gate de aprendizaje.
public interface IRepositorioTurnos
{
    Task<IReadOnlyList<Turno>> ObtenerActivosAsync(CancellationToken ct = default);

    // Marca el gate de aprendizaje una-vez-por-turno (UltimoAprendizajeEnUtc).
    Task MarcarAprendizajeAsync(Guid turnoId, DateTime enUtc, CancellationToken ct = default);

    // S9: último turno que el usuario eligió al ingresar (null = nunca eligió).
    Task<Guid?> ObtenerTurnoElegidoAsync(Guid usuarioId, CancellationToken ct = default);

    // S9: persiste la elección del usuario. false = turno inexistente/inactivo o usuario no hallado.
    Task<bool> GuardarTurnoElegidoAsync(Guid usuarioId, Guid turnoId, CancellationToken ct = default);
}
