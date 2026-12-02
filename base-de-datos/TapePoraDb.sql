/* ============================================================================
   TapePorãApp — MODELO DE DATOS FINAL
   Motor: SQL Server  ·  Servidor: localhost\SQLEXPRESS
   Base:  TapePoraDb

   CONSOLIDA TODAS LAS DECISIONES:

   1. SIN HERENCIA de usuarios. Un rol es un permiso, no una identidad:
      una sola tabla Usuarios + Rol con CHECK + id_cuadrillas nullable.
   2. NOMENCLATURA: PK = id_<tabla>; FK con el nombre exacto de su PK.
      Única excepción inevitable: ZonasCortadas.id_usuarios_levantado_por
      (la tabla referencia Usuarios dos veces y las columnas no pueden
      llamarse igual).
   3. FKs ON DELETE NO ACTION. SQL Server rechaza múltiples rutas de cascada
      (error 1785) y el historial no debe borrarse: los usuarios se
      desactivan, no se eliminan.
   4. HISTORIALES APPEND-ONLY: TareasEstadoHistorial, CorreccionesReporte,
      IntentosClasificacion.
   5. Tareas.id_reportes NOT NULL. La spec (línea 38) dice que el operador
      CONVIERTE UN REPORTE EN UNA TAREA. Tareas no guarda Direccion: se lee
      del reporte por JOIN (junto con Lat/Lng).
   6. Reportes.Direccion y ZonasCortadas.Direccion NO son redundantes:
      describen hechos distintos (reporte vecinal vs. corte oficial).
   7. Coordenadas NOT NULL + CHECK de rango.
   8. BROKER DE IA: ProveedoresIa.CuotaAgotadaHasta (una cuota se renueva),
      Reportes.UltimoIntentoEn (frena el reintento infinito) y
      IntentosClasificacion (historial de la cadena).

   ⚠ DESTRUCTIVO: el bloque 0 borra y recrea TapePoraDb.
     Comentá ese bloque si querés conservar la base existente.
   ============================================================================ */

SET NOCOUNT ON;
GO

/* ============================================================================
   0. RECREAR LA BASE DESDE CERO  (destructivo)
   ============================================================================ */
IF DB_ID(N'TapePoraDb') IS NOT NULL
BEGIN
    ALTER DATABASE [TapePoraDb] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [TapePoraDb];
END;
GO

CREATE DATABASE [TapePoraDb];
GO

USE [TapePoraDb];
GO

/* ============================================================================
   1. CUADRILLAS
   ============================================================================ */
CREATE TABLE [dbo].[Cuadrillas]
(
    [id_cuadrillas] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Cuadrillas_id_cuadrillas] DEFAULT (NEWSEQUENTIALID()),
    [Nombre]        NVARCHAR(100)    NOT NULL,
    [id_usuarios]   UNIQUEIDENTIFIER NULL,   -- responsable; FK se agrega tras Usuarios (ciclo)
    [Activa]        BIT              NOT NULL CONSTRAINT [DF_Cuadrillas_Activa]    DEFAULT (1),
    [CreatedAt]     DATETIME2(3)     NOT NULL CONSTRAINT [DF_Cuadrillas_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_Cuadrillas] PRIMARY KEY CLUSTERED ([id_cuadrillas]),
    CONSTRAINT [UQ_Cuadrillas_Nombre] UNIQUE ([Nombre])
);
GO

/* ============================================================================
   2. USUARIOS
   ============================================================================ */
CREATE TABLE [dbo].[Usuarios]
(
    [id_usuarios]    UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Usuarios_id_usuarios] DEFAULT (NEWSEQUENTIALID()),
    [NombreUsuario]  NVARCHAR(100)    NOT NULL,
    [ClaveHash]      NVARCHAR(256)    NOT NULL,   -- BCrypt
    [NombreCompleto] NVARCHAR(150)    NULL,
    [Rol]            NVARCHAR(50)     NOT NULL,
    [id_cuadrillas]  UNIQUEIDENTIFIER NULL,       -- solo rol Cuadrilla
    [Activo]         BIT              NOT NULL CONSTRAINT [DF_Usuarios_Activo]      DEFAULT (1),
    [UltimoAccesoEn] DATETIME2(3)     NULL,
    [CreatedAt]      DATETIME2(3)     NOT NULL CONSTRAINT [DF_Usuarios_CreatedAt]   DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_Usuarios] PRIMARY KEY CLUSTERED ([id_usuarios]),
    CONSTRAINT [UQ_Usuarios_NombreUsuario] UNIQUE ([NombreUsuario]),

    CONSTRAINT [CK_Usuarios_Rol]
        CHECK ([Rol] IN (N'Persona', N'OperadorCoe', N'Cuadrilla', N'Administrador')),

    -- Un integrante de cuadrilla siempre pertenece a una cuadrilla.
    -- ⚠ El seeder debe crear la cuadrilla y asignarla.
    CONSTRAINT [CK_Usuarios_Cuadrilla]
        CHECK ([Rol] <> N'Cuadrilla' OR [id_cuadrillas] IS NOT NULL),

    CONSTRAINT [FK_Usuarios_Cuadrillas]
        FOREIGN KEY ([id_cuadrillas]) REFERENCES [dbo].[Cuadrillas] ([id_cuadrillas])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_Usuarios_Rol]            ON [dbo].[Usuarios] ([Rol]);
CREATE INDEX [IX_Usuarios_id_cuadrillas]  ON [dbo].[Usuarios] ([id_cuadrillas]);
GO

-- Ciclo Cuadrillas <-> Usuarios: se resuelve con un ALTER posterior.
ALTER TABLE [dbo].[Cuadrillas]
    ADD CONSTRAINT [FK_Cuadrillas_Usuarios]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION;
GO

CREATE INDEX [IX_Cuadrillas_id_usuarios] ON [dbo].[Cuadrillas] ([id_usuarios]);
GO

/* ============================================================================
   3. PROVEEDORES IA (estado del broker)
   ============================================================================ */
CREATE TABLE [dbo].[ProveedoresIa]
(
    [id_proveedores_ia]  UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_ProveedoresIa_id_proveedores_ia] DEFAULT (NEWSEQUENTIALID()),
    [Nombre]             NVARCHAR(50)     NOT NULL,   -- Gemini | Groq | Mistral | OpenRouter...
    [Orden]              INT              NOT NULL,   -- prioridad en la cadena
    [FallosConsecutivos] INT              NOT NULL CONSTRAINT [DF_ProveedoresIa_Fallos] DEFAULT (0),
    [BloqueadoHasta]     DATETIME2(3)     NULL,       -- corte temporal tras N fallos
    [CuotaAgotadaHasta]  DATETIME2(3)     NULL,       -- NULL = con cupo; una fecha sí se renueva
    [UltimoUsoEn]        DATETIME2(3)     NULL,

    CONSTRAINT [PK_ProveedoresIa] PRIMARY KEY CLUSTERED ([id_proveedores_ia]),
    CONSTRAINT [UQ_ProveedoresIa_Nombre] UNIQUE ([Nombre])
    -- Sin CHECK de Nombre: la lista de proveedores es configuración, no dominio cerrado.
);
GO

/* ============================================================================
   4. REPORTES
   ============================================================================ */
CREATE TABLE [dbo].[Reportes]
(
    [id_reportes]       UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Reportes_id_reportes] DEFAULT (NEWSEQUENTIALID()),
    [Descripcion]       NVARCHAR(500)    NOT NULL,
    [Direccion]         NVARCHAR(300)    NULL,
    [FotoUrl]           NVARCHAR(1000)   NULL,       -- NULL = cargado a mano por el COE
    [Lat]               FLOAT            NOT NULL,
    [Lng]               FLOAT            NOT NULL,

    [Nivel]             NVARCHAR(50)     NOT NULL CONSTRAINT [DF_Reportes_Nivel]  DEFAULT (N'SinClasificar'),
    [Estado]            NVARCHAR(50)     NOT NULL CONSTRAINT [DF_Reportes_Estado] DEFAULT (N'Pendiente'),
    [id_proveedores_ia] UNIQUEIDENTIFIER NULL,       -- quién lo clasificó (el ganador)
    [ClasificadoEn]     DATETIME2(3)     NULL,
    [UltimoIntentoEn]   DATETIME2(3)     NULL,       -- freno del reintento

    [id_usuarios]       UNIQUEIDENTIFIER NULL,       -- autor; NULL = simulador
    [id_zonas_cortadas] UNIQUEIDENTIFIER NULL,       -- zona oficial asociada, si ya se confirmó
    [CreatedAt]         DATETIME2(3)     NOT NULL CONSTRAINT [DF_Reportes_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_Reportes] PRIMARY KEY CLUSTERED ([id_reportes]),

    CONSTRAINT [CK_Reportes_Nivel]
        CHECK ([Nivel] IN (N'SinClasificar', N'SePuedePasar', N'Precaucion', N'NoSePuedePasar')),

    CONSTRAINT [CK_Reportes_Estado]
        CHECK ([Estado] IN (N'Pendiente', N'Clasificado', N'Error')),

    CONSTRAINT [CK_Reportes_Coordenadas]
        CHECK ([Lat] BETWEEN -90 AND 90 AND [Lng] BETWEEN -180 AND 180),

    CONSTRAINT [FK_Reportes_Usuarios]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_Reportes_ProveedoresIa]
        FOREIGN KEY ([id_proveedores_ia]) REFERENCES [dbo].[ProveedoresIa] ([id_proveedores_ia])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_Reportes_Estado]             ON [dbo].[Reportes] ([Estado]);
CREATE INDEX [IX_Reportes_Nivel]              ON [dbo].[Reportes] ([Nivel]);
CREATE INDEX [IX_Reportes_CreatedAt]          ON [dbo].[Reportes] ([CreatedAt] DESC);
CREATE INDEX [IX_Reportes_id_usuarios]        ON [dbo].[Reportes] ([id_usuarios]);
CREATE INDEX [IX_Reportes_id_proveedores_ia]  ON [dbo].[Reportes] ([id_proveedores_ia]);
CREATE INDEX [IX_Reportes_id_zonas_cortadas]  ON [dbo].[Reportes] ([id_zonas_cortadas]);
GO

/* ============================================================================
   5. ZONAS CORTADAS
   Excepción de nomenclatura: referencia Usuarios dos veces.
   ============================================================================ */
CREATE TABLE [dbo].[ZonasCortadas]
(
    [id_zonas_cortadas]         UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_ZonasCortadas_id_zonas_cortadas] DEFAULT (NEWSEQUENTIALID()),
    [Descripcion]               NVARCHAR(500)    NOT NULL,
    [Direccion]                 NVARCHAR(300)    NULL,
    [Lat]                       FLOAT            NOT NULL,
    [Lng]                       FLOAT            NOT NULL,
    [Estado]                    NVARCHAR(50)     NOT NULL CONSTRAINT [DF_ZonasCortadas_Estado] DEFAULT (N'Vigente'),
    [id_usuarios]               UNIQUEIDENTIFIER NOT NULL,   -- creador
    [id_usuarios_levantado_por] UNIQUEIDENTIFIER NULL,       -- quién la levantó
    [LevantadoEn]               DATETIME2(3)     NULL,
    [CreatedAt]                 DATETIME2(3)     NOT NULL CONSTRAINT [DF_ZonasCortadas_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_ZonasCortadas] PRIMARY KEY CLUSTERED ([id_zonas_cortadas]),

    CONSTRAINT [CK_ZonasCortadas_Estado]
        CHECK ([Estado] IN (N'Vigente', N'Levantado')),

    CONSTRAINT [CK_ZonasCortadas_Levantado]
        CHECK ([Estado] <> N'Levantado' OR ([id_usuarios_levantado_por] IS NOT NULL AND [LevantadoEn] IS NOT NULL)),

    CONSTRAINT [CK_ZonasCortadas_Coordenadas]
        CHECK ([Lat] BETWEEN -90 AND 90 AND [Lng] BETWEEN -180 AND 180),

    CONSTRAINT [FK_ZonasCortadas_Usuarios_Creador]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_ZonasCortadas_Usuarios_LevantadoPor]
        FOREIGN KEY ([id_usuarios_levantado_por]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_ZonasCortadas_Estado]                     ON [dbo].[ZonasCortadas] ([Estado]);
CREATE INDEX [IX_ZonasCortadas_CreatedAt]                  ON [dbo].[ZonasCortadas] ([CreatedAt] DESC);
CREATE INDEX [IX_ZonasCortadas_id_usuarios]                ON [dbo].[ZonasCortadas] ([id_usuarios]);
CREATE INDEX [IX_ZonasCortadas_id_usuarios_levantado_por]  ON [dbo].[ZonasCortadas] ([id_usuarios_levantado_por]);
GO

/* La FK de Reportes -> ZonasCortadas se agrega después de crear ZonasCortadas:
   Reportes se crea antes en el script y SQL Server exige que la tabla
   referenciada ya exista al declarar la restricción. */
ALTER TABLE [dbo].[Reportes]
    ADD CONSTRAINT [FK_Reportes_ZonasCortadas]
    FOREIGN KEY ([id_zonas_cortadas]) REFERENCES [dbo].[ZonasCortadas] ([id_zonas_cortadas])
    ON DELETE NO ACTION;
GO

/* ============================================================================
   6. TAREAS
   id_reportes es obligatorio: toda tarea nace de un reporte.
   Sin Direccion: se lee del reporte.
   ============================================================================ */
CREATE TABLE [dbo].[Tareas]
(
    [id_tareas]         UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_Tareas_id_tareas] DEFAULT (NEWSEQUENTIALID()),
    [Descripcion]       NVARCHAR(500)    NOT NULL,
    [Instrucciones]     NVARCHAR(1000)   NULL,

    [id_reportes]       UNIQUEIDENTIFIER NOT NULL,   -- origen obligatorio
    [id_cuadrillas]     UNIQUEIDENTIFIER NULL,       -- NULL = todavía sin asignar
    [id_zonas_cortadas] UNIQUEIDENTIFIER NULL,       -- corte asociado, si aplica

    [Estado]            NVARCHAR(50)     NOT NULL CONSTRAINT [DF_Tareas_Estado] DEFAULT (N'Libre'),

    [id_usuarios]       UNIQUEIDENTIFIER NULL,       -- asignada por (asignación ACTUAL)
    [AsignadaEn]        DATETIME2(3)     NULL,
    [CreatedAt]         DATETIME2(3)     NOT NULL CONSTRAINT [DF_Tareas_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_Tareas] PRIMARY KEY CLUSTERED ([id_tareas]),

    CONSTRAINT [CK_Tareas_Estado]
        CHECK ([Estado] IN (N'Libre', N'EnCamino', N'Resuelto')),

    CONSTRAINT [FK_Tareas_Reportes]
        FOREIGN KEY ([id_reportes]) REFERENCES [dbo].[Reportes] ([id_reportes])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_Tareas_Cuadrillas]
        FOREIGN KEY ([id_cuadrillas]) REFERENCES [dbo].[Cuadrillas] ([id_cuadrillas])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_Tareas_ZonasCortadas]
        FOREIGN KEY ([id_zonas_cortadas]) REFERENCES [dbo].[ZonasCortadas] ([id_zonas_cortadas])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_Tareas_Usuarios]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_Tareas_Estado]             ON [dbo].[Tareas] ([Estado]);
CREATE INDEX [IX_Tareas_id_cuadrillas]      ON [dbo].[Tareas] ([id_cuadrillas]);
CREATE INDEX [IX_Tareas_id_reportes]        ON [dbo].[Tareas] ([id_reportes]);
CREATE INDEX [IX_Tareas_id_zonas_cortadas]  ON [dbo].[Tareas] ([id_zonas_cortadas]);
CREATE INDEX [IX_Tareas_id_usuarios]        ON [dbo].[Tareas] ([id_usuarios]);
GO

/* ============================================================================
   7. CLASIFICACIONES DE FOTO (caché de IA)
   ============================================================================ */
CREATE TABLE [dbo].[ClasificacionesFoto]
(
    [id_clasificaciones_foto] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_ClasificacionesFoto_id] DEFAULT (NEWSEQUENTIALID()),
    [FotoHash]                CHAR(64)         NOT NULL,   -- SHA-256 hex
    [Nivel]                   NVARCHAR(50)     NOT NULL,
    [id_proveedores_ia]       UNIQUEIDENTIFIER NOT NULL,
    [CreatedAt]               DATETIME2(3)     NOT NULL CONSTRAINT [DF_ClasificacionesFoto_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_ClasificacionesFoto] PRIMARY KEY CLUSTERED ([id_clasificaciones_foto]),
    CONSTRAINT [UQ_ClasificacionesFoto_Hash] UNIQUE ([FotoHash]),

    CONSTRAINT [CK_ClasificacionesFoto_Nivel]
        CHECK ([Nivel] IN (N'SePuedePasar', N'Precaucion', N'NoSePuedePasar')),

    CONSTRAINT [FK_ClasificacionesFoto_ProveedoresIa]
        FOREIGN KEY ([id_proveedores_ia]) REFERENCES [dbo].[ProveedoresIa] ([id_proveedores_ia])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_ClasificacionesFoto_id_proveedores_ia] ON [dbo].[ClasificacionesFoto] ([id_proveedores_ia]);
GO

/* ============================================================================
   8. TAREAS — HISTORIAL DE ESTADOS (append-only)
   ============================================================================ */
CREATE TABLE [dbo].[TareasEstadoHistorial]
(
    [id_tareas_estado_historial] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_TareasEstadoHistorial_id] DEFAULT (NEWSEQUENTIALID()),
    [id_tareas]                  UNIQUEIDENTIFIER NOT NULL,
    [EstadoAnterior]             NVARCHAR(50)     NULL,       -- NULL = creación
    [EstadoNuevo]                NVARCHAR(50)     NOT NULL,
    [id_usuarios]                UNIQUEIDENTIFIER NOT NULL,
    [CambiadoEn]                 DATETIME2(3)     NOT NULL CONSTRAINT [DF_TareasEstadoHistorial_Fecha] DEFAULT (SYSUTCDATETIME()),
    [Observacion]                NVARCHAR(500)    NULL,

    CONSTRAINT [PK_TareasEstadoHistorial] PRIMARY KEY CLUSTERED ([id_tareas_estado_historial]),

    CONSTRAINT [CK_TareasEstadoHistorial_Nuevo]
        CHECK ([EstadoNuevo] IN (N'Libre', N'EnCamino', N'Resuelto')),

    CONSTRAINT [CK_TareasEstadoHistorial_Anterior]
        CHECK ([EstadoAnterior] IS NULL OR [EstadoAnterior] IN (N'Libre', N'EnCamino', N'Resuelto')),

    CONSTRAINT [CK_TareasEstadoHistorial_Cambio]
        CHECK ([EstadoAnterior] IS NULL OR [EstadoAnterior] <> [EstadoNuevo]),

    CONSTRAINT [FK_TareasEstadoHistorial_Tareas]
        FOREIGN KEY ([id_tareas]) REFERENCES [dbo].[Tareas] ([id_tareas])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_TareasEstadoHistorial_Usuarios]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_TareasEstadoHistorial_id_tareas]  ON [dbo].[TareasEstadoHistorial] ([id_tareas], [CambiadoEn] DESC);
CREATE INDEX [IX_TareasEstadoHistorial_id_usuarios] ON [dbo].[TareasEstadoHistorial] ([id_usuarios]);
GO

/* ============================================================================
   9. REPORTES — HISTORIAL DE CORRECCIONES (append-only)
   ============================================================================ */
CREATE TABLE [dbo].[CorreccionesReporte]
(
    [id_correcciones_reporte] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_CorreccionesReporte_id] DEFAULT (NEWSEQUENTIALID()),
    [id_reportes]             UNIQUEIDENTIFIER NOT NULL,
    [NivelAnterior]           NVARCHAR(50)     NULL,       -- NULL = la IA no había clasificado
    [NivelNuevo]              NVARCHAR(50)     NOT NULL,
    [id_usuarios]             UNIQUEIDENTIFIER NOT NULL,   -- operador
    [CorregidoEn]             DATETIME2(3)     NOT NULL CONSTRAINT [DF_CorreccionesReporte_Fecha] DEFAULT (SYSUTCDATETIME()),
    [Motivo]                  NVARCHAR(500)    NULL,

    CONSTRAINT [PK_CorreccionesReporte] PRIMARY KEY CLUSTERED ([id_correcciones_reporte]),

    CONSTRAINT [CK_CorreccionesReporte_Nuevo]
        CHECK ([NivelNuevo] IN (N'SePuedePasar', N'Precaucion', N'NoSePuedePasar')),

    CONSTRAINT [CK_CorreccionesReporte_Anterior]
        CHECK ([NivelAnterior] IS NULL OR [NivelAnterior] IN (N'SePuedePasar', N'Precaucion', N'NoSePuedePasar')),

    CONSTRAINT [CK_CorreccionesReporte_Cambio]
        CHECK ([NivelAnterior] IS NULL OR [NivelAnterior] <> [NivelNuevo]),

    CONSTRAINT [FK_CorreccionesReporte_Reportes]
        FOREIGN KEY ([id_reportes]) REFERENCES [dbo].[Reportes] ([id_reportes])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_CorreccionesReporte_Usuarios]
        FOREIGN KEY ([id_usuarios]) REFERENCES [dbo].[Usuarios] ([id_usuarios])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_CorreccionesReporte_id_reportes] ON [dbo].[CorreccionesReporte] ([id_reportes], [CorregidoEn] DESC);
CREATE INDEX [IX_CorreccionesReporte_id_usuarios] ON [dbo].[CorreccionesReporte] ([id_usuarios]);
GO

/* ============================================================================
   10. INTENTOS DE CLASIFICACIÓN (historial del broker de IA, append-only)
   Reportes.id_proveedores_ia guarda el GANADOR; esta tabla guarda TODOS.
   ============================================================================ */
CREATE TABLE [dbo].[IntentosClasificacion]
(
    [id_intentos_clasificacion] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_IntentosClasificacion_id] DEFAULT (NEWSEQUENTIALID()),
    [id_reportes]               UNIQUEIDENTIFIER NOT NULL,
    [id_proveedores_ia]         UNIQUEIDENTIFIER NOT NULL,
    [OrdenIntento]              INT              NOT NULL,   -- 1, 2, 3... reinicia en cada reintento
    [Resultado]                 NVARCHAR(50)     NOT NULL,
    [NivelDevuelto]             NVARCHAR(50)     NULL,
    [DuracionMs]                INT              NULL,
    [MensajeError]              NVARCHAR(500)    NULL,
    [CreatedAt]                 DATETIME2(3)     NOT NULL CONSTRAINT [DF_IntentosClasificacion_CreatedAt] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_IntentosClasificacion] PRIMARY KEY CLUSTERED ([id_intentos_clasificacion]),

    CONSTRAINT [CK_IntentosClasificacion_Resultado]
        CHECK ([Resultado] IN (N'Exito', N'Timeout', N'Error', N'CuotaAgotada', N'RespuestaInvalida')),

    CONSTRAINT [CK_IntentosClasificacion_Nivel]
        CHECK ([NivelDevuelto] IS NULL
               OR [NivelDevuelto] IN (N'SePuedePasar', N'Precaucion', N'NoSePuedePasar')),

    CONSTRAINT [FK_IntentosClasificacion_Reportes]
        FOREIGN KEY ([id_reportes]) REFERENCES [dbo].[Reportes] ([id_reportes])
        ON DELETE NO ACTION,

    CONSTRAINT [FK_IntentosClasificacion_ProveedoresIa]
        FOREIGN KEY ([id_proveedores_ia]) REFERENCES [dbo].[ProveedoresIa] ([id_proveedores_ia])
        ON DELETE NO ACTION
);

CREATE INDEX [IX_IntentosClasificacion_id_reportes]       ON [dbo].[IntentosClasificacion] ([id_reportes], [OrdenIntento]);
CREATE INDEX [IX_IntentosClasificacion_id_proveedores_ia] ON [dbo].[IntentosClasificacion] ([id_proveedores_ia], [CreatedAt] DESC);
GO