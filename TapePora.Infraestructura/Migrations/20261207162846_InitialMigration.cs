using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TapePora.Infraestructura.Migrations
{
    /// <inheritdoc />
    public partial class InitialMigration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Cuadrillas",
                columns: table => new
                {
                    id_cuadrillas = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Activa = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cuadrillas", x => x.id_cuadrillas);
                });

            migrationBuilder.CreateTable(
                name: "Reportes",
                columns: table => new
                {
                    id_reportes = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    FotoUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Lat = table.Column<double>(type: "float", nullable: false),
                    Lng = table.Column<double>(type: "float", nullable: false),
                    Estado = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    id_proveedores_ia = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    ClasificadoEn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UltimoIntentoEn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    id_zonas_cortadas = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Nivel = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Direccion = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reportes", x => x.id_reportes);
                });

            migrationBuilder.CreateTable(
                name: "TareasEstadoHistorial",
                columns: table => new
                {
                    id_tareas_estado_historial = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    id_tareas = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    EstadoAnterior = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    EstadoNuevo = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CambiadoEn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Observacion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TareasEstadoHistorial", x => x.id_tareas_estado_historial);
                });

            migrationBuilder.CreateTable(
                name: "Usuarios",
                columns: table => new
                {
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    NombreUsuario = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ClaveHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                    Rol = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    NombreCompleto = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    Activo = table.Column<bool>(type: "bit", nullable: false),
                    id_cuadrillas = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Usuarios", x => x.id_usuarios);
                });

            migrationBuilder.CreateTable(
                name: "ZonasCortadas",
                columns: table => new
                {
                    id_zonas_cortadas = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Direccion = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Lat = table.Column<double>(type: "float", nullable: false),
                    Lng = table.Column<double>(type: "float", nullable: false),
                    Estado = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    id_usuarios_levantado_por = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    LevantadoEn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ZonasCortadas", x => x.id_zonas_cortadas);
                });

            migrationBuilder.CreateTable(
                name: "Tareas",
                columns: table => new
                {
                    id_tareas = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Instrucciones = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    id_reportes = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    id_cuadrillas = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    id_zonas_cortadas = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Estado = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    id_usuarios = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    AsignadaEn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Tareas", x => x.id_tareas);
                    table.ForeignKey(
                        name: "FK_Tareas_Cuadrillas_id_cuadrillas",
                        column: x => x.id_cuadrillas,
                        principalTable: "Cuadrillas",
                        principalColumn: "id_cuadrillas",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Tareas_Reportes_id_reportes",
                        column: x => x.id_reportes,
                        principalTable: "Reportes",
                        principalColumn: "id_reportes",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Cuadrillas_id_usuarios",
                table: "Cuadrillas",
                column: "id_usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Cuadrillas_Nombre",
                table: "Cuadrillas",
                column: "Nombre",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_CreatedAt",
                table: "Reportes",
                column: "CreatedAt",
                descending: new bool[0]);

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_Estado",
                table: "Reportes",
                column: "Estado");

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_id_proveedores_ia",
                table: "Reportes",
                column: "id_proveedores_ia");

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_id_usuarios",
                table: "Reportes",
                column: "id_usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_id_zonas_cortadas",
                table: "Reportes",
                column: "id_zonas_cortadas");

            migrationBuilder.CreateIndex(
                name: "IX_Reportes_Nivel",
                table: "Reportes",
                column: "Nivel");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_Estado",
                table: "Tareas",
                column: "Estado");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_id_cuadrillas",
                table: "Tareas",
                column: "id_cuadrillas");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_id_reportes",
                table: "Tareas",
                column: "id_reportes");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_id_usuarios",
                table: "Tareas",
                column: "id_usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_id_zonas_cortadas",
                table: "Tareas",
                column: "id_zonas_cortadas");

            migrationBuilder.CreateIndex(
                name: "IX_TareasEstadoHistorial_id_tareas_CambiadoEn",
                table: "TareasEstadoHistorial",
                columns: new[] { "id_tareas", "CambiadoEn" });

            migrationBuilder.CreateIndex(
                name: "IX_TareasEstadoHistorial_id_usuarios",
                table: "TareasEstadoHistorial",
                column: "id_usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_NombreUsuario",
                table: "Usuarios",
                column: "NombreUsuario",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ZonasCortadas_CreatedAt",
                table: "ZonasCortadas",
                column: "CreatedAt",
                descending: new bool[0]);

            migrationBuilder.CreateIndex(
                name: "IX_ZonasCortadas_Estado",
                table: "ZonasCortadas",
                column: "Estado");

            migrationBuilder.CreateIndex(
                name: "IX_ZonasCortadas_id_usuarios",
                table: "ZonasCortadas",
                column: "id_usuarios");

            migrationBuilder.CreateIndex(
                name: "IX_ZonasCortadas_id_usuarios_levantado_por",
                table: "ZonasCortadas",
                column: "id_usuarios_levantado_por");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Tareas");

            migrationBuilder.DropTable(
                name: "TareasEstadoHistorial");

            migrationBuilder.DropTable(
                name: "Usuarios");

            migrationBuilder.DropTable(
                name: "ZonasCortadas");

            migrationBuilder.DropTable(
                name: "Cuadrillas");

            migrationBuilder.DropTable(
                name: "Reportes");
        }
    }
}
