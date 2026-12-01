/* ============================================================================
   ALTER para bases TapePoraDb que ya fueron creadas con el script anterior.
   Agrega el vínculo Reportes -> ZonasCortadas sin recrear la base.

   Ejecutar UNA sola vez sobre cada base existente.
   NO ejecutar TapePoraDb.sql completo si querés conservar los datos:
   ese script borra y recrea la base.
   ============================================================================ */

SET NOCOUNT ON;
GO

USE [TapePoraDb];
GO

/* 1. Columna nullable: los reportes existentes quedan sin zona asociada. */
IF COL_LENGTH(N'dbo.Reportes', N'id_zonas_cortadas') IS NULL
BEGIN
    ALTER TABLE [dbo].[Reportes]
        ADD [id_zonas_cortadas] UNIQUEIDENTIFIER NULL;
END;
GO

/* 2. Índice para consultar los reportes de una zona. */
IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE [name] = N'IX_Reportes_id_zonas_cortadas'
      AND [object_id] = OBJECT_ID(N'dbo.Reportes')
)
BEGIN
    CREATE INDEX [IX_Reportes_id_zonas_cortadas]
        ON [dbo].[Reportes] ([id_zonas_cortadas]);
END;
GO

/* 3. FK. ZonasCortadas ya existe en las bases actuales. */
IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE [name] = N'FK_Reportes_ZonasCortadas'
      AND [parent_object_id] = OBJECT_ID(N'dbo.Reportes')
)
BEGIN
    ALTER TABLE [dbo].[Reportes]
        ADD CONSTRAINT [FK_Reportes_ZonasCortadas]
        FOREIGN KEY ([id_zonas_cortadas]) REFERENCES [dbo].[ZonasCortadas] ([id_zonas_cortadas])
        ON DELETE NO ACTION;
END;
GO
