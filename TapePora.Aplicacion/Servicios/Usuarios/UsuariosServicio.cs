using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Usuarios.DTOs;
using TapePora.Dominio.Modulos.Usuarios.Entities;
using TapePora.Dominio.Modulos.Usuarios.Enums;

namespace TapePora.Aplicacion.Servicios.Usuarios;

public class UsuariosServicio : IUsuariosServicio
{
    private const int LargoMinimoContrasena = 6;

    private readonly IRepositorioUsuarios _repositorio;
    private readonly IServicioClaves _servicioClaves;

    public UsuariosServicio(IRepositorioUsuarios repositorio, IServicioClaves servicioClaves)
    {
        _repositorio = repositorio;
        _servicioClaves = servicioClaves;
    }

    public async Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken ct = default)
    {
        var usuarios = await _repositorio.ObtenerTodosAsync(ct);
        return usuarios.Select(MapearADto).ToList();
    }

    public async Task<int> ObtenerCantidadVecinosAsync(CancellationToken ct = default)
        => await _repositorio.ContarPorRolAsync(RolUsuario.Persona, ct);

    public async Task<UsuarioDto?> ObtenerPorIdAsync(Guid id, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObtenerPorIdAsync(id, ct);
        return usuario is null ? null : MapearADto(usuario);
    }

    public async Task<UsuarioDto> CrearAsync(CrearUsuarioDto dto, CancellationToken ct = default)
    {
        var nombreNormalizado = NormalizarNombreUsuario(dto.NombreUsuario);
        ValidarNombreUsuario(nombreNormalizado);

        if (string.IsNullOrEmpty(dto.Contrasena) || dto.Contrasena.Length < LargoMinimoContrasena)
            throw new ArgumentException($"La contraseña debe tener al menos {LargoMinimoContrasena} caracteres.");

        var existente = await _repositorio.ObtenerPorNombreUsuarioAsync(nombreNormalizado, ct);
        if (existente is not null)
            throw new InvalidOperationException("Ya existe un usuario con ese nombre de usuario.");

        var (rol, cuadrillaId) = ResolverRolYCuadrilla(dto.Rol, dto.CuadrillaId);

        var usuario = new Usuario
        {
            NombreUsuario = nombreNormalizado,
            NombreCompleto = LimpiarNombreCompleto(dto.NombreCompleto),
            ClaveHash = _servicioClaves.Hash(dto.Contrasena),
            Rol = rol,
            Activo = true,
            CuadrillaId = cuadrillaId
        };

        await _repositorio.AgregarAsync(usuario, ct);
        return MapearADto(usuario);
    }

    public async Task<UsuarioDto?> ActualizarAsync(Guid id, ActualizarUsuarioDto dto, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObtenerPorIdAsync(id, ct);
        if (usuario is null)
            return null;

        var nombreNormalizado = NormalizarNombreUsuario(dto.NombreUsuario);
        ValidarNombreUsuario(nombreNormalizado);

        var duplicado = await _repositorio.ObtenerPorNombreUsuarioAsync(nombreNormalizado, ct);
        if (duplicado is not null && duplicado.Id != id)
            throw new InvalidOperationException("Ya existe otro usuario con ese nombre de usuario.");

        var (rol, cuadrillaId) = ResolverRolYCuadrilla(dto.Rol, dto.CuadrillaId);

        if (!string.IsNullOrEmpty(dto.NuevaContrasena) && dto.NuevaContrasena.Length < LargoMinimoContrasena)
            throw new ArgumentException($"La contraseña debe tener al menos {LargoMinimoContrasena} caracteres.");

        usuario.NombreUsuario = nombreNormalizado;
        usuario.NombreCompleto = LimpiarNombreCompleto(dto.NombreCompleto);
        usuario.Rol = rol;
        usuario.CuadrillaId = cuadrillaId;

        if (!string.IsNullOrEmpty(dto.NuevaContrasena))
            usuario.ClaveHash = _servicioClaves.Hash(dto.NuevaContrasena);

        await _repositorio.ActualizarAsync(usuario, ct);
        return MapearADto(usuario);
    }

    public async Task<bool> DesactivarAsync(Guid id, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObtenerPorIdAsync(id, ct);
        if (usuario is null)
            return false;

        usuario.Activo = false;
        await _repositorio.ActualizarAsync(usuario, ct);
        return true;
    }

    public async Task<bool> ReactivarAsync(Guid id, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObtenerPorIdAsync(id, ct);
        if (usuario is null)
            return false;

        usuario.Activo = true;
        await _repositorio.ActualizarAsync(usuario, ct);
        return true;
    }

    private static string NormalizarNombreUsuario(string? nombreUsuario)
        => (nombreUsuario ?? string.Empty).Trim().ToLowerInvariant();

    private static void ValidarNombreUsuario(string nombreNormalizado)
    {
        if (string.IsNullOrWhiteSpace(nombreNormalizado))
            throw new ArgumentException("El nombre de usuario es obligatorio.");
        if (nombreNormalizado.Any(char.IsWhiteSpace))
            throw new ArgumentException("El nombre de usuario no puede tener espacios.");
    }

    private static string? LimpiarNombreCompleto(string? nombreCompleto)
        => string.IsNullOrWhiteSpace(nombreCompleto) ? null : nombreCompleto.Trim();

    private static (RolUsuario Rol, Guid? CuadrillaId) ResolverRolYCuadrilla(string? rolTexto, Guid? cuadrillaId)
    {
        if (!Enum.TryParse<RolUsuario>(rolTexto, ignoreCase: true, out var rol) || !Enum.IsDefined(rol))
            throw new ArgumentException("El rol especificado no es válido.");

        if (rol == RolUsuario.Cuadrilla && cuadrillaId is null)
            throw new ArgumentException("El rol Cuadrilla requiere una cuadrilla asignada.");

        return (rol, rol == RolUsuario.Cuadrilla ? cuadrillaId : null);
    }

    private static UsuarioDto MapearADto(Usuario usuario) => new()
    {
        Id = usuario.Id,
        NombreUsuario = usuario.NombreUsuario,
        NombreCompleto = usuario.NombreCompleto,
        Rol = usuario.Rol.ToString(),
        Activo = usuario.Activo,
        CuadrillaId = usuario.CuadrillaId
    };
}