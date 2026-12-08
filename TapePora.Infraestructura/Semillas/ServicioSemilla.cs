using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.Turnos.Entities;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Semillas;

/// <summary>Crea los usuarios iniciales solo cuando la tabla de usuarios está vacía.</summary>
public class ServicioSemilla : IServicioSemilla
{
    private static readonly (string NombreUsuario, RolUsuario Rol)[] UsuariosIniciales =
    {
        ("lucia.fernandez", RolUsuario.OperadorCoe),
        ("marcos.sosa", RolUsuario.Cuadrilla),
        ("ramiro.ojeda", RolUsuario.Persona),
        ("admin.tapepora", RolUsuario.Administrador),
    };

    private readonly AppDbContext _context;
    private readonly IServicioClaves _claves;
    private readonly IConfiguration _configuracion;

    public ServicioSemilla(AppDbContext context, IServicioClaves claves, IConfiguration configuracion)
    {
        _context = context;
        _claves = claves;
        _configuracion = configuracion;
    }

    // Turnos del COE: 3 horarios fijos, idempotente (cualquier fila existente corta el seed).
    // Va ANTES del early-return de usuarios porque ese se saltea todo si la tabla ya tiene filas.
    private async Task SembrarTurnosAsync(CancellationToken ct)
    {
        if (await _context.Turnos.AnyAsync(ct))
            return;

        _context.Turnos.AddRange(
            new Turno { Nombre = "Mañana", HoraInicio = new TimeSpan(7, 0, 0), HoraFin = new TimeSpan(15, 0, 0) },
            new Turno { Nombre = "Tarde", HoraInicio = new TimeSpan(15, 0, 0), HoraFin = new TimeSpan(23, 0, 0) },
            new Turno { Nombre = "Noche", HoraInicio = new TimeSpan(23, 0, 0), HoraFin = new TimeSpan(7, 0, 0) });

        await _context.SaveChangesAsync(ct);
    }

    public async Task SembrarAsync(CancellationToken ct = default)
    {
        await SembrarTurnosAsync(ct);

        var claveSemilla = _configuracion["Semilla:Clave"];

        // Usuarios de prueba (demo): si hay clave de semilla configurada, sus contraseñas se
        // sincronizan con ella en cada arranque. Así el entorno desplegado siempre acepta la
        // clave documentada (ej. tapeDemo123) aunque la base ya exista de un deploy anterior.
        // Sin clave configurada no se toca nada (comportamiento histórico en local).
        if (!string.IsNullOrWhiteSpace(claveSemilla))
            await SincronizarClavesDemoAsync(claveSemilla, ct);

        if (await _context.Usuarios.AnyAsync(ct))
            return;

        if (string.IsNullOrWhiteSpace(claveSemilla))
            throw new InvalidOperationException(
                "Falta la clave de la semilla (Semilla:Clave). " +
                "Configurala con User Secrets en local o con la variable de entorno Semilla__Clave en el deploy.");

        var claveHash = _claves.Hash(claveSemilla);

        // el script de Axel obliga a que un usuario con rol Cuadrilla tenga una cuadrilla asignada,
        // así que primero creo una cuadrilla de prueba
        var cuadrilla = new Cuadrilla { Nombre = "Cuadrilla Centro" };
        await _context.Cuadrillas.AddAsync(cuadrilla, ct);

        // la guardo YA en la base, antes que los usuarios: el usuario apunta a la cuadrilla (FK),
        // así que la cuadrilla tiene que existir primero o SQL Server rechaza al usuario
        await _context.SaveChangesAsync(ct);

        var usuarios = UsuariosIniciales
            .Select(usuario => new Usuario
            {
                NombreUsuario = usuario.NombreUsuario,
                ClaveHash = claveHash,
                Rol = usuario.Rol,
                                // si el rol es Cuadrilla le asigno la cuadrilla que creé arriba; si no, null (no tiene).
                // condición ? siVerdadero : siFalso = un if/else en una sola línea (igual que en C# de siempre)
                CuadrillaId = usuario.Rol == RolUsuario.Cuadrilla ? cuadrilla.Id : null,
            })
            .ToList();

        await _context.Usuarios.AddRangeAsync(usuarios, ct);
        await _context.SaveChangesAsync(ct);
    }

    // Igual la contraseña de los usuarios de prueba a la clave de semilla vigente.
    private async Task SincronizarClavesDemoAsync(string claveSemilla, CancellationToken ct)
    {
        var nombres = UsuariosIniciales.Select(usuario => usuario.NombreUsuario).ToList();
        var existentes = await _context.Usuarios
            .Where(usuario => nombres.Contains(usuario.NombreUsuario))
            .ToListAsync(ct);

        var cambiaron = false;
        foreach (var usuario in existentes)
        {
            if (!_claves.Verificar(claveSemilla, usuario.ClaveHash))
            {
                usuario.ClaveHash = _claves.Hash(claveSemilla);
                cambiaron = true;
            }
        }

        if (cambiaron)
            await _context.SaveChangesAsync(ct);
    }
}
