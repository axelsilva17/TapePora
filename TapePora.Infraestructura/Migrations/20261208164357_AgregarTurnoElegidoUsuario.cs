using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TapePora.Infraestructura.Migrations
{
    /// <inheritdoc />
    public partial class AgregarTurnoElegidoUsuario : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "TurnoElegidoId",
                table: "Usuarios",
                type: "uniqueidentifier",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TurnoElegidoId",
                table: "Usuarios");
        }
    }
}
