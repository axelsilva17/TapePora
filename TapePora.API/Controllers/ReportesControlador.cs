using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.Comun;
using TapePora.Aplicacion.Servicios.Reportes.DTOs;

namespace TapePora.API.Controllers;

[ApiController]
[Route("api/reportes")]
[Authorize]
public class ReportesControlador : ControllerBase
{
       private readonly IReportesServicio _reportesServicio;
    // el "entorno" del servidor: lo uso para saber dónde está la carpeta wwwroot (para guardar fotos)
    private readonly IWebHostEnvironment _entorno;

    // 1. Inyectamos servicio de reportes y el entorno (inyección de dependencias, como en el Bloque 2)
    public ReportesControlador(IReportesServicio reportesServicio, IWebHostEnvironment entorno)
    {
        _reportesServicio = reportesServicio;
        _entorno = entorno;
    }

    /// <summary>Obtiene todos los reportes cargados en el sistema.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ReporteDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ReporteDto>>> ObtenerTodos(CancellationToken ct)
    {
        var reportes = await _reportesServicio.ObtenerTodosAsync(ct);
        return Ok(reportes);
    }

    /// <summary>Obtiene los reportes del usuario autenticado.</summary>
    [HttpGet("mios")]
    [ProducesResponseType(typeof(IReadOnlyList<ReporteDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<IReadOnlyList<ReporteDto>>> ObtenerMios(CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
            return Unauthorized();

        var reportes = await _reportesServicio.ObtenerMiosAsync(usuarioId, ct);
        return Ok(reportes);
    }

    /// <summary>Obtiene un reporte puntual por su id.</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ReporteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReporteDto>> ObtenerPorId(Guid id, CancellationToken ct)
    {
        var reporte = await _reportesServicio.ObtenerPorIdAsync(id, ct);

        // el servicio devuelve null cuando el id no existe
        return reporte is null ? NotFound() : Ok(reporte);
    }

    /// <summary>Actualiza la clasificación de un reporte. Solo COE/Administrador.</summary>
    [HttpPatch("{id:guid}/clasificacion")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ReporteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReporteDto>> ActualizarClasificacion(Guid id, [FromBody] ActualizarClasificacionReporteDto dto, CancellationToken ct)
    {
        try
        {
            var reporte = await _reportesServicio.ActualizarClasificacionAsync(id, dto, ct);
            return Ok(reporte);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>Actualiza los datos editables de un reporte. Solo COE/Administrador.</summary>
    [HttpPut("{id:guid}")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(typeof(ReporteDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReporteDto>> Actualizar(Guid id, [FromBody] ActualizarReporteDto dto, CancellationToken ct)
    {
        var actualizado = await _reportesServicio.ActualizarAsync(id, dto, ct);
        return actualizado is null ? NotFound() : Ok(actualizado);
    }

    /// <summary>Elimina un reporte sin registros asociados. Solo COE/Administrador.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "CoeOAdministrador")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Eliminar(Guid id, CancellationToken ct)
    {
        var resultado = await _reportesServicio.EliminarAsync(id, ct);

        return resultado switch
        {
            ResultadoEliminacion.NoEncontrado => NotFound(),
            ResultadoEliminacion.TieneDependencias => Conflict(new { mensaje = "El reporte tiene registros asociados y no se puede eliminar." }),
            _ => NoContent(),
        };
    }

    /// <summary>Permite a un vecino registrar un nuevo reporte con foto y ubicación.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(ReporteDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<ReporteDto>> Crear([FromBody] CrearReporteDto dto, CancellationToken ct)
    {
        // el autor sale del token; si el claim falta o no es un Guid, el reporte queda sin autor (NULL)
        var idUsuarios = Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : (Guid?)null;

        var creado = await _reportesServicio.CrearAsync(dto, idUsuarios, ct);
        return CreatedAtAction(nameof(ObtenerPorId), new { id = creado.Id }, creado);
    }

        /// <summary>Sube la foto de un reporte y devuelve la dirección donde quedó guardada.</summary>
    // POST /api/reportes/foto: el front manda el archivo y yo le devuelvo { url: "/fotos/abc.jpg" }
    [HttpPost("foto")]
    public async Task<ActionResult> SubirFoto(IFormFile foto, CancellationToken ct)
    {
        // IFormFile = el archivo que llega desde el formulario (como un "File" que subió el usuario)

        // 1) validaciones, como hacía con Data Annotations en el Bloque 2: si algo está mal → BadRequest (400)
        if (foto == null || foto.Length == 0)
            return BadRequest("No llegó ninguna foto.");

        // máximo 5 MB (5 * 1024 * 1024 bytes): una foto de celular comprimida pesa mucho menos
        if (foto.Length > 5 * 1024 * 1024)
            return BadRequest("La foto es muy pesada (máximo 5 MB).");

        // solo acepto imágenes: miro la extensión del archivo (.jpg, .png...) en minúscula
        var extensionesPermitidas = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        var extension = Path.GetExtension(foto.FileName).ToLowerInvariant();
        if (!extensionesPermitidas.Contains(extension))
            return BadRequest("Solo se aceptan fotos .jpg, .png o .webp.");

        // 2) le pongo un nombre ÚNICO con un Guid, así dos fotos con el mismo nombre no se pisan
        var nombreArchivo = $"{Guid.NewGuid()}{extension}";

        // 3) armo la ruta: .../TapePora.API/wwwroot/fotos/<nombre>
        // WebRootPath = la ruta de la carpeta wwwroot en la compu
        var carpeta = Path.Combine(_entorno.WebRootPath, "fotos");
        Directory.CreateDirectory(carpeta); // por si la carpeta no existe (si ya existe, no hace nada)
        var rutaCompleta = Path.Combine(carpeta, nombreArchivo);

        // 4) creo el archivo y copio la foto adentro.
        // "await using" = cuando termino, cierra el archivo solo (como un using con IDisposable en C#).
        // Escribo System.IO.File porque "File" solo choca con un método del controller que se llama igual
        await using (var archivo = System.IO.File.Create(rutaCompleta))
        {
            await foto.CopyToAsync(archivo, ct);
        }

        // 5) devuelvo la dirección para verla: wwwroot/fotos/abc.jpg se ve en /fotos/abc.jpg
        return Ok(new { url = $"/fotos/{nombreArchivo}" });
    }
}