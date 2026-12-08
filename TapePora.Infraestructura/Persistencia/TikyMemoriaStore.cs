using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using TapePora.Aplicacion.Interfaces;
using TapePora.Aplicacion.Servicios.DTOs;

namespace TapePora.Infraestructura.Persistencia;

/// <summary>
/// Memoria Tiky, tipo Engram, sobre SQLite SEPARADO <c>tiky-memory.db</c> con SQL CRUDO vía Microsoft.Data.Sqlite.
/// - NO EF Core para la memoria, NO la DB principal, NO migraciones, NO Database.Migrate/EnsureCreated.
/// - <c>CREATE TABLE IF NOT EXISTS</c>.
/// - Tabla <c>TikyMemoria</c>(id,title,content,type,topic_key,scope,session,created_at,updated_at).
/// - mem_save: upsert por topic_key. mem_search: FTS5 (<c>TikyMemoria_fts</c>) con fallback LIKE + top_k/limit.
/// - PRAGMA journal_mode=WAL, synchronous=NORMAL, busy_timeout, foreign_keys.
/// - Índices en topic_key / scope / type / updated_at.
/// </summary>
public sealed partial class TikyMemoriaStore : ITikyMemoriaStore, IDisposable
{
    private const string NombreTabla = "TikyMemoria";
    private const string NombreTablaFts = "TikyMemoria_fts";
    private const int BusyTimeoutMs = 5000;
    private const int TopKPorDefecto = 10;
    private const int TopKMaximo = 100;

    // CREATE TABLE IF NOT EXISTS + índices. Sin tocar ninguna DB principal ni migraciones.
    private const string EsquemaSql = """
        CREATE TABLE IF NOT EXISTS TikyMemoria (
            id         TEXT NOT NULL PRIMARY KEY,
            title      TEXT NOT NULL,
            content    TEXT NOT NULL,
            type       TEXT NULL,
            topic_key  TEXT NULL,
            scope      TEXT NULL,
            session    TEXT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_TikyMemoria_topic_key  ON TikyMemoria(topic_key);
        CREATE INDEX IF NOT EXISTS idx_TikyMemoria_scope      ON TikyMemoria(scope);
        CREATE INDEX IF NOT EXISTS idx_TikyMemoria_type       ON TikyMemoria(type);
        CREATE INDEX IF NOT EXISTS idx_TikyMemoria_updated_at ON TikyMemoria(updated_at);
        CREATE UNIQUE INDEX IF NOT EXISTS ux_TikyMemoria_topic_key
            ON TikyMemoria(topic_key)
            WHERE topic_key IS NOT NULL AND topic_key <> '';
        """;

    // FTS5 externo sobre title/content + triggers de sincronización. Si SQLite no tiene FTS5, se ignora (fallback LIKE).
    private const string EsquemaFtsSql = """
        CREATE VIRTUAL TABLE IF NOT EXISTS TikyMemoria_fts USING fts5(
            title,
            content,
            content='TikyMemoria',
            content_rowid='rowid'
        );
        CREATE TRIGGER IF NOT EXISTS TikyMemoria_ai AFTER INSERT ON TikyMemoria BEGIN
            INSERT INTO TikyMemoria_fts(rowid, title, content)
            VALUES (new.rowid, new.title, new.content);
        END;
        CREATE TRIGGER IF NOT EXISTS TikyMemoria_ad AFTER DELETE ON TikyMemoria BEGIN
            INSERT INTO TikyMemoria_fts(TikyMemoria_fts, rowid, title, content)
            VALUES ('delete', old.rowid, old.title, old.content);
        END;
        CREATE TRIGGER IF NOT EXISTS TikyMemoria_au AFTER UPDATE ON TikyMemoria BEGIN
            INSERT INTO TikyMemoria_fts(TikyMemoria_fts, rowid, title, content)
            VALUES ('delete', old.rowid, old.title, old.content);
            INSERT INTO TikyMemoria_fts(rowid, title, content)
            VALUES (new.rowid, new.title, new.content);
        END;
        """;

    // upsert por topic_key: si hay topic_key no vacío y ya existe, actualiza y conserva id + created_at.
    private const string UpsertSql = """
        INSERT INTO TikyMemoria (id, title, content, type, topic_key, scope, session, created_at, updated_at)
        VALUES (@id, @title, @content, @type, @topic_key, @scope, @session, @created_at, @updated_at)
        ON CONFLICT(topic_key) WHERE topic_key IS NOT NULL AND topic_key <> ''
        DO UPDATE SET
            title      = excluded.title,
            content    = excluded.content,
            type       = excluded.type,
            scope      = COALESCE(excluded.scope, TikyMemoria.scope),
            session    = COALESCE(excluded.session, TikyMemoria.session),
            updated_at = excluded.updated_at;
        """;

    private const string ColumnasSelect = "id, title, content, type, topic_key, scope, session, created_at, updated_at";

    private readonly string _connectionString;
    private readonly SemaphoreSlim _writeLock = new(1, 1);
    private int _tableReady;
    private bool _ftsDisponible = true;

    public TikyMemoriaStore(IConfiguration configuracion)
    {
        ArgumentNullException.ThrowIfNull(configuracion);

        // SQLite separado; por defecto tiky-memory.db. Configurable. NUNCA la DB principal.
        _connectionString =
            configuracion["TikyMemoria:ConnectionString"]
            ?? configuracion.GetConnectionString("TikyMemoria")
            ?? "Data Source=tiky-memory.db";
    }

    /// <summary>mem_save: upsert por topic_key. Lanza ante fallo; <see cref="TikyMemoriaServicio"/> aplica fallback sin memoria.</summary>
    public async Task<TikyMemoriaDto> mem_save(TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(memoria);

        var title = (memoria.Title ?? string.Empty).Trim();
        if (title.Length == 0)
            throw new ArgumentException("mem_save requiere title no vacío.", nameof(memoria));

        await EnsureTableAsync(ct);

        var id = string.IsNullOrWhiteSpace(memoria.Id) ? Guid.NewGuid().ToString("N") : memoria.Id.Trim();
        var content = memoria.Content ?? string.Empty;
        var type = NormalizarNull(memoria.Type);
        var topicKey = NormalizarNull(memoria.TopicKey);
        var scope = NormalizarNull(memoria.Scope);
        var session = NormalizarNull(memoria.Session);
        var ahora = AhoraIso();

        await _writeLock.WaitAsync(ct);
        try
        {
            await using var connection = await AbrirAsync(ct);
            await using var command = connection.CreateCommand();
            command.CommandText = UpsertSql;
            Agregar(command, "@id", id);
            Agregar(command, "@title", title);
            Agregar(command, "@content", content);
            Agregar(command, "@type", type);
            Agregar(command, "@topic_key", topicKey);
            Agregar(command, "@scope", scope);
            Agregar(command, "@session", session);
            Agregar(command, "@created_at", ahora);
            Agregar(command, "@updated_at", ahora);
            await command.ExecuteNonQueryAsync(ct);
        }
        finally
        {
            _writeLock.Release();
        }

        // releer lo persistido (id conservado en upsert, created_at original).
        await using var readConnection = await AbrirAsync(ct);
        await using var read = readConnection.CreateCommand();
        read.CommandText = $"""
            SELECT {ColumnasSelect}
            FROM {NombreTabla}
            WHERE id = @id
               OR (@topic_key IS NOT NULL AND topic_key = @topic_key)
            ORDER BY updated_at DESC
            LIMIT 1;
            """;
        Agregar(read, "@id", id);
        Agregar(read, "@topic_key", topicKey);

        await using var reader = await read.ExecuteReaderAsync(ct);
        if (await reader.ReadAsync(ct))
            return Leer(reader);

        // No debería pasar tras un upsert exitoso; no inventamos: devolvemos lo que intentamos guardar.
        return new TikyMemoriaDto
        {
            Id = id,
            Title = title,
            Content = content,
            Type = type,
            TopicKey = topicKey,
            Scope = scope,
            Session = session,
            CreatedAt = ahora,
            UpdatedAt = ahora,
        };
    }

    /// <summary>mem_update: actualiza por id exacto. Conserva created_at; actualiza updated_at; null si no existe.</summary>
    public async Task<TikyMemoriaDto?> mem_update(TikyMemoriaDto memoria, CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(memoria);
        var id = (memoria.Id ?? string.Empty).Trim(); if (id.Length == 0) return null;
        var title = (memoria.Title ?? string.Empty).Trim(); if (title.Length == 0) throw new ArgumentException("mem_update requiere title no vacío.", nameof(memoria));
        await EnsureTableAsync(ct);

        var content = memoria.Content ?? string.Empty; var type = NormalizarNull(memoria.Type); var topicKey = NormalizarNull(memoria.TopicKey); var scope = NormalizarNull(memoria.Scope); var session = NormalizarNull(memoria.Session); var ahora = AhoraIso();
        await _writeLock.WaitAsync(ct);
        try { await using var connection = await AbrirAsync(ct); await using var command = connection.CreateCommand(); command.CommandText = """UPDATE TikyMemoria SET title=@title, content=@content, type=@type, topic_key=@topic_key, scope=@scope, session=@session, updated_at=@updated_at WHERE id=@id;"""; Agregar(command,"@id",id); Agregar(command,"@title",title); Agregar(command,"@content",content); Agregar(command,"@type",type); Agregar(command,"@topic_key",topicKey); Agregar(command,"@scope",scope); Agregar(command,"@session",session); Agregar(command,"@updated_at",ahora); var filas = await command.ExecuteNonQueryAsync(ct); if (filas == 0) return null; }
        finally { _writeLock.Release(); }

        await using var readConnection = await AbrirAsync(ct); await using var read = readConnection.CreateCommand(); read.CommandText = $"SELECT {ColumnasSelect} FROM {NombreTabla} WHERE id=@id LIMIT 1;"; Agregar(read,"@id",id); await using var reader = await read.ExecuteReaderAsync(ct); return await reader.ReadAsync(ct) ? Leer(reader) : null;
    }

    /// <summary>mem_search: FTS5 con fallback LIKE + filtros + top_k. Lanza ante fallo; el servicio aplica fallback sin memoria.</summary>
    public async Task<IReadOnlyList<TikyMemoriaDto>> mem_search(
        string? query = null,
        string? scope = null,
        string? type = null,
        string? topicKey = null,
        string? session = null,
        int topK = TopKPorDefecto,
        CancellationToken ct = default)
    {
        await EnsureTableAsync(ct);

        topK = Math.Clamp(topK, 1, TopKMaximo);
        var scopeF = NormalizarNull(scope);
        var typeF = NormalizarNull(type);
        var topicKeyF = NormalizarNull(topicKey);
        var sessionF = NormalizarNull(session);
        var match = ConstruirMatchFts(query);

        await using var connection = await AbrirAsync(ct);

        // 1) FTS5
        if (_ftsDisponible && match is not null)
        {
            try
            {
                var fts = await BuscarFtsAsync(connection, match, scopeF, typeF, topicKeyF, sessionF, topK, ct);
                return fts;
            }
            catch (SqliteException)
            {
                // FTS5 no disponible / sintaxis / tabla ausente: fallback LIKE.
                _ftsDisponible = false;
            }
        }

        // 2) fallback LIKE (también cuando no hay tokens o no hay FTS5)
        return await BuscarLikeAsync(connection, query, scopeF, typeF, topicKeyF, sessionF, topK, ct);
    }

    private async Task<IReadOnlyList<TikyMemoriaDto>> BuscarFtsAsync(
        SqliteConnection connection,
        string match,
        string? scope,
        string? type,
        string? topicKey,
        string? session,
        int topK,
        CancellationToken ct)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = $"""
            SELECT {Prefijar("m", ColumnasSelect)}
            FROM {NombreTablaFts} AS f
            JOIN {NombreTabla} AS m ON m.rowid = f.rowid
            WHERE {NombreTablaFts} MATCH @match
              AND (@scope IS NULL OR m.scope = @scope)
              AND (@type IS NULL OR m.type = @type)
              AND (@topic_key IS NULL OR m.topic_key = @topic_key)
              AND (@session IS NULL OR m.session = @session)
            ORDER BY bm25({NombreTablaFts})
            LIMIT @top_k;
            """;
        Agregar(command, "@match", match);
        Agregar(command, "@scope", scope);
        Agregar(command, "@type", type);
        Agregar(command, "@topic_key", topicKey);
        Agregar(command, "@session", session);
        Agregar(command, "@top_k", topK);

        await using var reader = await command.ExecuteReaderAsync(ct);
        var resultado = new List<TikyMemoriaDto>();
        while (await reader.ReadAsync(ct))
            resultado.Add(Leer(reader));
        return resultado;
    }

    private async Task<IReadOnlyList<TikyMemoriaDto>> BuscarLikeAsync(
        SqliteConnection connection,
        string? query,
        string? scope,
        string? type,
        string? topicKey,
        string? session,
        int topK,
        CancellationToken ct)
    {
        var condicionTexto = string.IsNullOrWhiteSpace(query)
            ? string.Empty
            : "AND (title LIKE @pat ESCAPE '\\' OR content LIKE @pat ESCAPE '\\')";

        await using var command = connection.CreateCommand();
        command.CommandText = $"""
            SELECT {ColumnasSelect}
            FROM {NombreTabla}
            WHERE (@scope IS NULL OR scope = @scope)
              AND (@type IS NULL OR type = @type)
              AND (@topic_key IS NULL OR topic_key = @topic_key)
              AND (@session IS NULL OR session = @session)
              {condicionTexto}
            ORDER BY updated_at DESC
            LIMIT @top_k;
            """;
        Agregar(command, "@scope", scope);
        Agregar(command, "@type", type);
        Agregar(command, "@topic_key", topicKey);
        Agregar(command, "@session", session);
        Agregar(command, "@top_k", topK);
        if (!string.IsNullOrWhiteSpace(query))
            Agregar(command, "@pat", "%" + EscaparLike(query.Trim()) + "%");

        await using var reader = await command.ExecuteReaderAsync(ct);
        var resultado = new List<TikyMemoriaDto>();
        while (await reader.ReadAsync(ct))
            resultado.Add(Leer(reader));
        return resultado;
    }

    private async Task EnsureTableAsync(CancellationToken ct)
    {
        if (Volatile.Read(ref _tableReady) == 1)
            return;

        await _writeLock.WaitAsync(ct);
        try
        {
            if (_tableReady == 1)
                return;

            await using var connection = await AbrirAsync(ct);

            await using (var schema = connection.CreateCommand())
            {
                schema.CommandText = EsquemaSql;
                await schema.ExecuteNonQueryAsync(ct);
            }

            // FTS5 es best-effort: si no está compilado, seguimos con LIKE.
            try
            {
                await using var fts = connection.CreateCommand();
                fts.CommandText = EsquemaFtsSql;
                await fts.ExecuteNonQueryAsync(ct);

                // reconstruir índice FTS por si había datos previos.
                await using var rebuild = connection.CreateCommand();
                rebuild.CommandText = $"INSERT INTO {NombreTablaFts}({NombreTablaFts}) VALUES('rebuild');";
                await rebuild.ExecuteNonQueryAsync(ct);

                _ftsDisponible = true;
            }
            catch (SqliteException)
            {
                _ftsDisponible = false;
            }

            Volatile.Write(ref _tableReady, 1);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    private async Task<SqliteConnection> AbrirAsync(CancellationToken ct)
    {
        var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(ct);

        // PRAGMAs de rendimiento/concurrencia por conexión.
        await using var pragma = connection.CreateCommand();
        pragma.CommandText = $"""
            PRAGMA journal_mode=WAL;
            PRAGMA synchronous=NORMAL;
            PRAGMA busy_timeout={BusyTimeoutMs};
            PRAGMA foreign_keys=ON;
            """;
        await pragma.ExecuteNonQueryAsync(ct);

        return connection;
    }

    // Construye una expresión MATCH segura para FTS5: tokens alfanuméricos entre comillas, OR. Sin inyección de sintaxis.
    private static string? ConstruirMatchFts(string? query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return null;

        var tokens = TokenRegex().Matches(query)
            .Select(m => m.Value)
            .Where(t => t.Length > 0)
            .Select(t => "\"" + t.Replace("\"", "\"\"") + "\"")
            .ToList();

        return tokens.Count == 0 ? null : string.Join(" OR ", tokens);
    }

    private static string EscaparLike(string valor)
    {
        return valor
            .Replace("\\", "\\\\")
            .Replace("%", "\\%")
            .Replace("_", "\\_");
    }

    private static string? NormalizarNull(string? valor)
    {
        if (string.IsNullOrWhiteSpace(valor))
            return null;
        return valor.Trim();
    }

    private static string AhoraIso() => DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffffffZ", CultureInfo.InvariantCulture);

    private static void Agregar(SqliteCommand command, string nombre, object? valor)
    {
        var p = command.CreateParameter();
        p.ParameterName = nombre;
        p.Value = valor ?? DBNull.Value;
        command.Parameters.Add(p);
    }

    private static string Prefijar(string alias, string columnas)
    {
        return string.Join(", ", columnas.Split(',').Select(c => alias + "." + c.Trim()));
    }

    private static TikyMemoriaDto Leer(SqliteDataReader reader)
    {
        return new TikyMemoriaDto
        {
            Id = reader.GetString(0),
            Title = reader.GetString(1),
            Content = reader.GetString(2),
            Type = reader.IsDBNull(3) ? null : reader.GetString(3),
            TopicKey = reader.IsDBNull(4) ? null : reader.GetString(4),
            Scope = reader.IsDBNull(5) ? null : reader.GetString(5),
            Session = reader.IsDBNull(6) ? null : reader.GetString(6),
            CreatedAt = reader.GetString(7),
            UpdatedAt = reader.GetString(8),
        };
    }

    [GeneratedRegex(@"[\p{L}\p{N}]+")]
    private static partial Regex TokenRegex();

    public void Dispose()
    {
        _writeLock.Dispose();
    }
}
