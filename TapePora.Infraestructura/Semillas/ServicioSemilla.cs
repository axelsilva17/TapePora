using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TapePora.Aplicacion.Interfaces;
using TapePora.Dominio.Modulos.Reportes.Entities;
using TapePora.Dominio.Modulos.Reportes.Enums;
using TapePora.Dominio.Modulos.TareasCuadrillas.Entities;
using TapePora.Dominio.Modulos.TareasCuadrillas.Enums;
using TapePora.Dominio.Modulos.Turnos.Entities;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;
using TapePora.Dominio.Modulos.ZonasCortadas.Enums;
using TapePora.Infraestructura.Persistence;

namespace TapePora.Infraestructura.Semillas;

/// <summary>Carga inicial idempotente del sistema: usuarios, cuadrilla, zonas cortadas,
/// reportes con fotos, tareas y su historial de estados.</summary>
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

    // Turnos del COE: 3 horarios fijos, idempotente.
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

    // Usuarios de prueba (demo): si hay clave de semilla, sus contraseñas se sincronizan
    // con ella en cada arranque. Idempotente.
    private async Task SembrarUsuariosYCuadrillaAsync(string claveHash)
    {
        if (await _context.Usuarios.AnyAsync(default))
            return;

        // el script obliga a que un usuario con rol Cuadrilla tenga una cuadrilla asignada
        var cuadrilla = new Cuadrilla { Nombre = "Cuadrilla Centro", Activa = true };
        await _context.Cuadrillas.AddAsync(cuadrilla, default);

        // la cuadrilla tiene que existir antes que el usuario que apunta a ella (FK)
        await _context.SaveChangesAsync(default);

        var usuarios = UsuariosIniciales
            .Select(usuario => new Usuario
            {
                NombreUsuario = usuario.NombreUsuario,
                ClaveHash = claveHash,
                Rol = usuario.Rol,
                CuadrillaId = usuario.Rol == RolUsuario.Cuadrilla ? cuadrilla.Id : null,
                NombreCompleto = null,
                Activo = true,
            })
            .ToList();

        await _context.Usuarios.AddRangeAsync(usuarios, default);
        await _context.SaveChangesAsync(default);
    }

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

    // Datos de demo para mostrar el sistema completo: 2 zonas cortadas, 10 reportes con
    // fotos, 5 de esos reportes en zona cortada, tareas con distintos estados + historial.
    // Idempotente: si ya hay reportes, no vuelve a crear nada.
    private async Task SembrarDatosDemoAsync(CancellationToken ct)
    {
        if (await _context.Reportes.AnyAsync(ct))
            return;

        var admin = await _context.Usuarios
            .FirstAsync(u => u.NombreUsuario == "admin.tapepora", ct);
        var operador = await _context.Usuarios
            .FirstAsync(u => u.NombreUsuario == "lucia.fernandez", ct);
        var vecino = await _context.Usuarios
            .FirstAsync(u => u.NombreUsuario == "ramiro.ojeda", ct);
        var cuadrilla = await _context.Cuadrillas
            .FirstAsync(c => c.Nombre == "Cuadrilla Centro", ct);

        // 2 zonas cortadas, vigentes, en Corrientes.
        var zonaA = new ZonaCortada
        {
            Descripcion = "Zona céntrica inundada - Junín y San Lorenzo",
            Direccion = "Junín y San Lorenzo, Corrientes",
            Lat = -27.4680,
            Lng = -58.8300,
            Estado = EstadoZonaCortada.Vigente,
            IdUsuarios = operador.Id,
        };
        var zonaB = new ZonaCortada
        {
            Descripcion = "Barrio bajo agua - Maipú y Buenos Aires",
            Direccion = "Maipú y Buenos Aires, Corrientes",
            Lat = -27.4720,
            Lng = -58.8260,
            Estado = EstadoZonaCortada.Vigente,
            IdUsuarios = operador.Id,
        };
        _context.ZonasCortadas.AddRange(zonaA, zonaB);
        await _context.SaveChangesAsync(ct);

        // 10 reportes: 5 con zona cortada (3 en zonaA, 2 en zonaB), 5 sin zona.
        // Estados y niveles variados para mostrar el sistema completo.
        var reportes = new[]
        {
            new Reporte
            {
                Descripcion = "Agua sobre calle Junín, imposible pasar",
                FotoUrl = "/fotos/foto-01.webp",
                Lat = -27.4690,
                Lng = -58.8310,
                Estado = EstadoReporte.Pendiente,
                Nivel = NivelClasificacion.SinClasificar,
                Direccion = "Junín 1200, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = null,
            },
            new Reporte
            {
                Descripcion = "Corte total en San Lorenzo por anegamiento",
                FotoUrl = "/fotos/foto-02.webp",
                Lat = -27.4675,
                Lng = -58.8290,
                Estado = EstadoReporte.Clasificado,
                Nivel = NivelClasificacion.NoSePuedePasar,
                Direccion = "San Lorenzo 800, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = zonaA.Id,
            },
            new Reporte
            {
                Descripcion = "Maipú bajo agua, vehículos varados",
                FotoUrl = "/fotos/foto-03.webp",
                Lat = -27.4730,
                Lng = -58.8270,
                Estado = EstadoReporte.Clasificado,
                Nivel = NivelClasificacion.Precaucion,
                Direccion = "Maipú 500, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = zonaB.Id,
            },
            new Reporte
            {
                Descripcion = "Santa Fe entre 9 de Julio y Rivadavia, agua a la rodilla",
                FotoUrl = "/fotos/foto-04.webp",
                Lat = -27.4710,
                Lng = -58.8320,
                Estado = EstadoReporte.Pendiente,
                Nivel = NivelClasificacion.SePuedePasar,
                Direccion = "Santa Fe 1500, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = null,
            },
            new Reporte
            {
                Descripcion = "Córdoba y San Martín, alcantarilla tapada",
                FotoUrl = "/fotos/foto-05.webp",
                Lat = -27.4660,
                Lng = -58.8280,
                Estado = EstadoReporte.Error,
                Nivel = NivelClasificacion.SinClasificar,
                Direccion = "Córdoba 900, Corrientes",
                IdUsuarios = admin.Id,
                ZonaCortadaId = zonaA.Id,
            },
            new Reporte
            {
                Descripcion = "25 de Mayo completamente inundado",
                FotoUrl = "/fotos/foto-06.webp",
                Lat = -27.4700,
                Lng = -58.8330,
                Estado = EstadoReporte.Clasificado,
                Nivel = NivelClasificacion.NoSePuedePasar,
                Direccion = "25 de Mayo 600, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = zonaB.Id,
            },
            new Reporte
            {
                Descripcion = "Laprida y Salta, agua lenta pero presente",
                FotoUrl = "/fotos/foto-07.webp",
                Lat = -27.4740,
                Lng = -58.8310,
                Estado = EstadoReporte.Pendiente,
                Nivel = NivelClasificacion.SePuedePasar,
                Direccion = "Laprida 1000, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = null,
            },
            new Reporte
            {
                Descripcion = "Pellegrini bajo agua, sin acceso",
                FotoUrl = "/fotos/foto-08.webp",
                Lat = -27.4650,
                Lng = -58.8250,
                Estado = EstadoReporte.Clasificado,
                Nivel = NivelClasificacion.Precaucion,
                Direccion = "Pellegrini 200, Corrientes",
                IdUsuarios = admin.Id,
                ZonaCortadaId = null,
            },
            new Reporte
            {
                Descripcion = "Berón de Astrada y 3 de Abril, corte",
                FotoUrl = "/fotos/foto-09.webp",
                Lat = -27.4695,
                Lng = -58.8285,
                Estado = EstadoReporte.Clasificado,
                Nivel = NivelClasificacion.NoSePuedePasar,
                Direccion = "Berón de Astrada 700, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = zonaA.Id,
            },
            new Reporte
            {
                Descripcion = "Independencia y Catamarca, anegamiento",
                FotoUrl = "/fotos/foto-10.webp",
                Lat = -27.4715,
                Lng = -58.8295,
                Estado = EstadoReporte.Pendiente,
                Nivel = NivelClasificacion.SinClasificar,
                Direccion = "Independencia 400, Corrientes",
                IdUsuarios = vecino.Id,
                ZonaCortadaId = zonaB.Id,
            },
        };
        _context.Reportes.AddRange(reportes);
        await _context.SaveChangesAsync(ct);

        // Tareas para 5 reportes, con distintos estados + historial append-only.
        var ahora = DateTime.UtcNow;
        var tareas = new[]
        {
            // R-002 (zonaA): resuelta
            new Tarea
            {
                Descripcion = "Despejar San Lorenzo y verificar desagüe",
                Instrucciones = "Llevar pala y bolsas. Confirmar con el operador antes de levantar.",
                ReporteId = reportes[1].Id,
                CuadrillaId = cuadrilla.Id,
                ZonaCortadaId = zonaA.Id,
                Estado = EstadoTarea.Resuelto,
                IdUsuarios = admin.Id,
                AsignadaEn = ahora.AddDays(-2),
            },
            // R-006 (zonaB): en camino
            new Tarea
            {
                Descripcion = "Bombeo de agua en 25 de Mayo",
                Instrucciones = "Usar motobomba. Equipo de 2 personas.",
                ReporteId = reportes[5].Id,
                CuadrillaId = cuadrilla.Id,
                ZonaCortadaId = zonaB.Id,
                Estado = EstadoTarea.EnCamino,
                IdUsuarios = admin.Id,
                AsignadaEn = ahora.AddHours(-6),
            },
            // R-004 (sin zona): libre (asignada pero sin empezar)
            new Tarea
            {
                Descripcion = "Revisar acumulamiento en Santa Fe",
                Instrucciones = "Fotos del estado antes y después.",
                ReporteId = reportes[3].Id,
                CuadrillaId = cuadrilla.Id,
                Estado = EstadoTarea.Libre,
                IdUsuarios = admin.Id,
                AsignadaEn = ahora.AddHours(-1),
            },
            // R-009 (zonaA): resuelta
            new Tarea
            {
                Descripcion = "Liberar Berón de Astrada",
                Instrucciones = "Retirar escombros y señalar la zona.",
                ReporteId = reportes[8].Id,
                CuadrillaId = cuadrilla.Id,
                ZonaCortadaId = zonaA.Id,
                Estado = EstadoTarea.Resuelto,
                IdUsuarios = admin.Id,
                AsignadaEn = ahora.AddDays(-1),
            },
            // R-010 (zonaB): en camino
            new Tarea
            {
                Descripcion = "Inspección en Independencia y Catamarca",
                Instrucciones = "Verificar si el corte sigue vigente.",
                ReporteId = reportes[9].Id,
                CuadrillaId = cuadrilla.Id,
                ZonaCortadaId = zonaB.Id,
                Estado = EstadoTarea.EnCamino,
                IdUsuarios = admin.Id,
                AsignadaEn = ahora.AddHours(-3),
            },
        };
        _context.Tareas.AddRange(tareas);
        await _context.SaveChangesAsync(ct);

        // Historial de estados de tarea (append-only).
        var historial = new List<TareaEstadoHistorial>
        {
            // Tarea 1 (R-002): Libre -> EnCamino -> Resuelto
            new TareaEstadoHistorial { TareaId = tareas[0].Id, EstadoAnterior = null, EstadoNuevo = "Libre", IdUsuarios = admin.Id, CambiadoEn = tareas[0].AsignadaEn ?? ahora, Observacion = "Tarea creada" },
            new TareaEstadoHistorial { TareaId = tareas[0].Id, EstadoAnterior = "Libre", EstadoNuevo = "EnCamino", IdUsuarios = admin.Id, CambiadoEn = ahora.AddDays(-2).AddHours(1), Observacion = "Cuadrilla en camino" },
            new TareaEstadoHistorial { TareaId = tareas[0].Id, EstadoAnterior = "EnCamino", EstadoNuevo = "Resuelto", IdUsuarios = admin.Id, CambiadoEn = ahora.AddDays(-1), Observacion = "Zona despejada" },
            // Tarea 2 (R-006): Libre -> EnCamino
            new TareaEstadoHistorial { TareaId = tareas[1].Id, EstadoAnterior = null, EstadoNuevo = "Libre", IdUsuarios = admin.Id, CambiadoEn = tareas[1].AsignadaEn ?? ahora, Observacion = "Tarea creada" },
            new TareaEstadoHistorial { TareaId = tareas[1].Id, EstadoAnterior = "Libre", EstadoNuevo = "EnCamino", IdUsuarios = admin.Id, CambiadoEn = ahora.AddHours(-6).AddMinutes(30), Observacion = "Salió del depósito" },
            // Tarea 3 (R-004): Libre (solo creación)
            new TareaEstadoHistorial { TareaId = tareas[2].Id, EstadoAnterior = null, EstadoNuevo = "Libre", IdUsuarios = admin.Id, CambiadoEn = tareas[2].AsignadaEn ?? ahora, Observacion = "Tarea creada" },
            // Tarea 4 (R-009): Libre -> Resuelto
            new TareaEstadoHistorial { TareaId = tareas[3].Id, EstadoAnterior = null, EstadoNuevo = "Libre", IdUsuarios = admin.Id, CambiadoEn = tareas[3].AsignadaEn ?? ahora, Observacion = "Tarea creada" },
            new TareaEstadoHistorial { TareaId = tareas[3].Id, EstadoAnterior = "Libre", EstadoNuevo = "Resuelto", IdUsuarios = admin.Id, CambiadoEn = ahora.AddDays(-1).AddHours(2), Observacion = "Completada" },
            // Tarea 5 (R-010): Libre -> EnCamino
            new TareaEstadoHistorial { TareaId = tareas[4].Id, EstadoAnterior = null, EstadoNuevo = "Libre", IdUsuarios = admin.Id, CambiadoEn = tareas[4].AsignadaEn ?? ahora, Observacion = "Tarea creada" },
            new TareaEstadoHistorial { TareaId = tareas[4].Id, EstadoAnterior = "Libre", EstadoNuevo = "EnCamino", IdUsuarios = admin.Id, CambiadoEn = ahora.AddHours(-3).AddMinutes(15), Observacion = "En ruta" },
        };
        _context.TareasEstadoHistorial.AddRange(historial);
        await _context.SaveChangesAsync(ct);
    }

    public async Task SembrarAsync(CancellationToken ct = default)
    {
        await SembrarTurnosAsync(ct);

        var claveSemilla = _configuracion["Semilla:Clave"];

        // Usuarios de prueba: sincronizar claves si está configurada, crear si no existen.
        if (!string.IsNullOrWhiteSpace(claveSemilla))
            await SincronizarClavesDemoAsync(claveSemilla, ct);

        var claveHash = !string.IsNullOrWhiteSpace(claveSemilla)
            ? _claves.Hash(claveSemilla)
            : string.Empty;

        await SembrarUsuariosYCuadrillaAsync(claveHash);
        await SembrarDatosDemoAsync(ct);
    }
}
