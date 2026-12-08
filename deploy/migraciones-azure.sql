IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [Cuadrillas] (
        [id_cuadrillas] uniqueidentifier NOT NULL,
        [Nombre] nvarchar(100) NOT NULL,
        [id_usuarios] uniqueidentifier NULL,
        [Activa] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Cuadrillas] PRIMARY KEY ([id_cuadrillas])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [Reportes] (
        [id_reportes] uniqueidentifier NOT NULL,
        [Descripcion] nvarchar(500) NOT NULL,
        [FotoUrl] nvarchar(1000) NULL,
        [Lat] float NOT NULL,
        [Lng] float NOT NULL,
        [Estado] nvarchar(50) NOT NULL,
        [id_proveedores_ia] uniqueidentifier NULL,
        [ClasificadoEn] datetime2 NULL,
        [UltimoIntentoEn] datetime2 NULL,
        [id_usuarios] uniqueidentifier NULL,
        [id_zonas_cortadas] uniqueidentifier NULL,
        [Nivel] nvarchar(50) NOT NULL,
        [Direccion] nvarchar(300) NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Reportes] PRIMARY KEY ([id_reportes])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [TareasEstadoHistorial] (
        [id_tareas_estado_historial] uniqueidentifier NOT NULL,
        [id_tareas] uniqueidentifier NOT NULL,
        [EstadoAnterior] nvarchar(50) NULL,
        [EstadoNuevo] nvarchar(50) NOT NULL,
        [id_usuarios] uniqueidentifier NOT NULL,
        [CambiadoEn] datetime2 NOT NULL,
        [Observacion] nvarchar(500) NULL,
        CONSTRAINT [PK_TareasEstadoHistorial] PRIMARY KEY ([id_tareas_estado_historial])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [Usuarios] (
        [id_usuarios] uniqueidentifier NOT NULL,
        [NombreUsuario] nvarchar(100) NOT NULL,
        [ClaveHash] nvarchar(256) NOT NULL,
        [Rol] nvarchar(50) NOT NULL,
        [NombreCompleto] nvarchar(150) NULL,
        [Activo] bit NOT NULL,
        [id_cuadrillas] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Usuarios] PRIMARY KEY ([id_usuarios])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [ZonasCortadas] (
        [id_zonas_cortadas] uniqueidentifier NOT NULL,
        [Descripcion] nvarchar(500) NOT NULL,
        [Direccion] nvarchar(300) NULL,
        [Lat] float NOT NULL,
        [Lng] float NOT NULL,
        [Estado] nvarchar(50) NOT NULL,
        [id_usuarios] uniqueidentifier NOT NULL,
        [id_usuarios_levantado_por] uniqueidentifier NULL,
        [LevantadoEn] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_ZonasCortadas] PRIMARY KEY ([id_zonas_cortadas])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE TABLE [Tareas] (
        [id_tareas] uniqueidentifier NOT NULL,
        [Descripcion] nvarchar(500) NOT NULL,
        [Instrucciones] nvarchar(1000) NULL,
        [id_reportes] uniqueidentifier NOT NULL,
        [id_cuadrillas] uniqueidentifier NULL,
        [id_zonas_cortadas] uniqueidentifier NULL,
        [Estado] nvarchar(50) NOT NULL,
        [id_usuarios] uniqueidentifier NULL,
        [AsignadaEn] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Tareas] PRIMARY KEY ([id_tareas]),
        CONSTRAINT [FK_Tareas_Cuadrillas_id_cuadrillas] FOREIGN KEY ([id_cuadrillas]) REFERENCES [Cuadrillas] ([id_cuadrillas]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Tareas_Reportes_id_reportes] FOREIGN KEY ([id_reportes]) REFERENCES [Reportes] ([id_reportes]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Cuadrillas_id_usuarios] ON [Cuadrillas] ([id_usuarios]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Cuadrillas_Nombre] ON [Cuadrillas] ([Nombre]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_CreatedAt] ON [Reportes] ([CreatedAt] DESC);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_Estado] ON [Reportes] ([Estado]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_id_proveedores_ia] ON [Reportes] ([id_proveedores_ia]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_id_usuarios] ON [Reportes] ([id_usuarios]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_id_zonas_cortadas] ON [Reportes] ([id_zonas_cortadas]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Reportes_Nivel] ON [Reportes] ([Nivel]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Tareas_Estado] ON [Tareas] ([Estado]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Tareas_id_cuadrillas] ON [Tareas] ([id_cuadrillas]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Tareas_id_reportes] ON [Tareas] ([id_reportes]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Tareas_id_usuarios] ON [Tareas] ([id_usuarios]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_Tareas_id_zonas_cortadas] ON [Tareas] ([id_zonas_cortadas]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_TareasEstadoHistorial_id_tareas_CambiadoEn] ON [TareasEstadoHistorial] ([id_tareas], [CambiadoEn]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_TareasEstadoHistorial_id_usuarios] ON [TareasEstadoHistorial] ([id_usuarios]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Usuarios_NombreUsuario] ON [Usuarios] ([NombreUsuario]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_ZonasCortadas_CreatedAt] ON [ZonasCortadas] ([CreatedAt] DESC);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_ZonasCortadas_Estado] ON [ZonasCortadas] ([Estado]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_ZonasCortadas_id_usuarios] ON [ZonasCortadas] ([id_usuarios]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    CREATE INDEX [IX_ZonasCortadas_id_usuarios_levantado_por] ON [ZonasCortadas] ([id_usuarios_levantado_por]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207162846_InitialMigration'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207162846_InitialMigration', N'10.0.0');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208161421_AgregarTurno'
)
BEGIN
    CREATE TABLE [Turnos] (
        [Id] uniqueidentifier NOT NULL,
        [Nombre] nvarchar(50) NOT NULL,
        [HoraInicio] time NOT NULL,
        [HoraFin] time NOT NULL,
        [Activo] bit NOT NULL,
        [UltimoAprendizajeEnUtc] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_Turnos] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208161421_AgregarTurno'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Turnos_Nombre] ON [Turnos] ([Nombre]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208161421_AgregarTurno'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261208161421_AgregarTurno', N'10.0.0');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208164357_AgregarTurnoElegidoUsuario'
)
BEGIN
    ALTER TABLE [Usuarios] ADD [TurnoElegidoId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261208164357_AgregarTurnoElegidoUsuario'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261208164357_AgregarTurnoElegidoUsuario', N'10.0.0');
END;

COMMIT;
GO

