using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Infraestructura.Persistencia;

/// <summary>Persistencia cruda de OrdenVisita con SQL Server; no usa EF Core ni migraciones.</summary>
public sealed class OrdenVisitaStore : IOrdenVisitaStore
{
    private const string NombreTabla = "OrdenVisita";

    // SQL Server no soporta CREATE TABLE IF NOT EXISTS; se usa la forma equivalente IF NOT EXISTS ... CREATE TABLE.
    private const string CrearTablaSiNoExisteSql = """
        IF NOT EXISTS (
            SELECT 1
            FROM sys.tables
            WHERE name = N'OrdenVisita'
              AND schema_id = SCHEMA_ID(N'dbo'))
        BEGIN
            CREATE TABLE dbo.OrdenVisita (
                CuadrillaId UNIQUEIDENTIFIER NOT NULL,
                Turno NVARCHAR(50) NOT NULL,
                ReporteId UNIQUEIDENTIFIER NOT NULL,
                TareaId UNIQUEIDENTIFIER NOT NULL,
                Orden INT NOT NULL,
                NombreCalle NVARCHAR(200) NULL,
                Visitado BIT NOT NULL CONSTRAINT DF_OrdenVisita_Visitado DEFAULT (0),
                CONSTRAINT PK_OrdenVisita PRIMARY KEY (CuadrillaId, Turno, ReporteId, TareaId)
            );
        END;
        """;

    private readonly string _connectionString;

    public OrdenVisitaStore(IConfiguration configuracion)
    {
        ArgumentNullException.ThrowIfNull(configuracion);

        _connectionString =
            configuracion.GetConnectionString("OrdenVisitaConnection") ??
            configuracion.GetConnectionString("DefaultConnection") ??
            throw new InvalidOperationException("Falta la cadena de conexion para OrdenVisita.");
    }

    public async Task<OrdenVisitaDto> GuardarOrdenAsync(OrdenVisitaDto orden, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(orden);
        await EnsureTableAsync(ct);

        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(ct);

        using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(ct);

        try
        {
            await using (var delete = new SqlCommand(
                $"DELETE FROM dbo.{NombreTabla} WHERE CuadrillaId = @CuadrillaId AND Turno = @Turno",
                connection,
                transaction))
            {
                delete.Parameters.Add("@CuadrillaId", SqlDbType.UniqueIdentifier).Value = orden.CuadrillaId;
                delete.Parameters.Add("@Turno", SqlDbType.NVarChar, 50).Value = orden.Turno;
                await delete.ExecuteNonQueryAsync(ct);
            }

            foreach (var parada in orden.Paradas)
            {
                await using var insert = new SqlCommand(
                    $"""
                    INSERT INTO dbo.{NombreTabla}
                        (CuadrillaId, Turno, ReporteId, TareaId, Orden, NombreCalle, Visitado)
                    VALUES
                        (@CuadrillaId, @Turno, @ReporteId, @TareaId, @Orden, @NombreCalle, @Visitado);
                    """,
                    connection,
                    transaction);

                insert.Parameters.Add("@CuadrillaId", SqlDbType.UniqueIdentifier).Value = orden.CuadrillaId;
                insert.Parameters.Add("@Turno", SqlDbType.NVarChar, 50).Value = orden.Turno;
                insert.Parameters.Add("@ReporteId", SqlDbType.UniqueIdentifier).Value = parada.ReporteId;
                insert.Parameters.Add("@TareaId", SqlDbType.UniqueIdentifier).Value = parada.TareaId;
                insert.Parameters.Add("@Orden", SqlDbType.Int).Value = parada.Orden;
                insert.Parameters.Add("@NombreCalle", SqlDbType.NVarChar, 200).Value =
                    (object?)parada.NombreCalle ?? DBNull.Value;
                insert.Parameters.Add("@Visitado", SqlDbType.Bit).Value = parada.Visitado;

                await insert.ExecuteNonQueryAsync(ct);
            }

            await transaction.CommitAsync(ct);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }

        return new OrdenVisitaDto
        {
            CuadrillaId = orden.CuadrillaId,
            Turno = orden.Turno,
            Paradas = orden.Paradas.OrderBy(p => p.Orden).ToList(),
        };
    }

    public async Task<OrdenVisitaDto?> ObtenerOrdenAsync(Guid cuadrillaId, string turno, CancellationToken ct = default)
    {
        await EnsureTableAsync(ct);

        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(ct);

        await using var command = new SqlCommand(
            $"""
            SELECT CuadrillaId, Turno, ReporteId, TareaId, Orden, NombreCalle, Visitado
            FROM dbo.{NombreTabla}
            WHERE CuadrillaId = @CuadrillaId
              AND Turno = @Turno
            ORDER BY Orden, ReporteId, TareaId;
            """,
            connection);

        command.Parameters.Add("@CuadrillaId", SqlDbType.UniqueIdentifier).Value = cuadrillaId;
        command.Parameters.Add("@Turno", SqlDbType.NVarChar, 50).Value = turno;

        await using var reader = await command.ExecuteReaderAsync(ct);
        var paradas = new List<ParadaVisitaDto>();
        string? turnoGuardado = null;

        while (await reader.ReadAsync(ct))
        {
            turnoGuardado = reader.GetString(1);
            paradas.Add(LeerParada(reader));
        }

        if (paradas.Count == 0)
            return null;

        return new OrdenVisitaDto
        {
            CuadrillaId = cuadrillaId,
            Turno = turnoGuardado ?? turno,
            Paradas = paradas,
        };
    }

    public async Task<ParadaVisitaDto?> MarcarParadaVisitadaAsync(MarcarParadaVisitadaDto dto, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(dto);
        await EnsureTableAsync(ct);

        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(ct);

        await using (var update = new SqlCommand(
            $"""
            UPDATE dbo.{NombreTabla}
            SET Visitado = @Visitado
            WHERE CuadrillaId = @CuadrillaId
              AND Turno = @Turno
              AND ReporteId = @ReporteId
              AND TareaId = @TareaId;
            """,
            connection))
        {
            update.Parameters.Add("@CuadrillaId", SqlDbType.UniqueIdentifier).Value = dto.CuadrillaId;
            update.Parameters.Add("@Turno", SqlDbType.NVarChar, 50).Value = dto.Turno;
            update.Parameters.Add("@ReporteId", SqlDbType.UniqueIdentifier).Value = dto.ReporteId;
            update.Parameters.Add("@TareaId", SqlDbType.UniqueIdentifier).Value = dto.TareaId;
            update.Parameters.Add("@Visitado", SqlDbType.Bit).Value = dto.Visitado;

            var afectadas = await update.ExecuteNonQueryAsync(ct);
            if (afectadas == 0)
                return null;
        }

        await using var select = new SqlCommand(
            $"""
            SELECT CuadrillaId, Turno, ReporteId, TareaId, Orden, NombreCalle, Visitado
            FROM dbo.{NombreTabla}
            WHERE CuadrillaId = @CuadrillaId
              AND Turno = @Turno
              AND ReporteId = @ReporteId
              AND TareaId = @TareaId;
            """,
            connection);

        select.Parameters.Add("@CuadrillaId", SqlDbType.UniqueIdentifier).Value = dto.CuadrillaId;
        select.Parameters.Add("@Turno", SqlDbType.NVarChar, 50).Value = dto.Turno;
        select.Parameters.Add("@ReporteId", SqlDbType.UniqueIdentifier).Value = dto.ReporteId;
        select.Parameters.Add("@TareaId", SqlDbType.UniqueIdentifier).Value = dto.TareaId;

        await using var reader = await select.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct))
            return null;

        return LeerParada(reader);
    }

    private async Task EnsureTableAsync(CancellationToken ct)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(ct);

        await using var command = new SqlCommand(CrearTablaSiNoExisteSql, connection);
        await command.ExecuteNonQueryAsync(ct);
    }

    private static ParadaVisitaDto LeerParada(SqlDataReader reader)
    {
        return new ParadaVisitaDto
        {
            ReporteId = reader.GetGuid(2),
            TareaId = reader.GetGuid(3),
            Orden = reader.GetInt32(4),
            NombreCalle = reader.IsDBNull(5) ? null : reader.GetString(5),
            Visitado = reader.GetBoolean(6),
        };
    }
}
