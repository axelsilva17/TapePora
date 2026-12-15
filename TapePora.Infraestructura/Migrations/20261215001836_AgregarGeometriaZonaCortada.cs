using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TapePora.Infraestructura.Migrations
{
    /// <inheritdoc />
    public partial class AgregarGeometriaZonaCortada : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NombreCalle",
                table: "ZonasCortadas",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Puntos",
                table: "ZonasCortadas",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "NombreCalle",
                table: "ZonasCortadas");

            migrationBuilder.DropColumn(
                name: "Puntos",
                table: "ZonasCortadas");
        }
    }
}
