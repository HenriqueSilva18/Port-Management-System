using Microsoft.EntityFrameworkCore.Migrations;
using System;

#nullable disable

namespace DataModel.Migrations
{
    /// <inheritdoc />
    public partial class AddVisitExecutions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "VisitExecutions",
                columns: table => new
                {
                    Id = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false),
                    NotificationId = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false),
                    VesselIMO = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false),
                    ActualArrivalTime = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatorId = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false),
                    Status = table.Column<string>(type: "longtext", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VisitExecutions", x => x.Id);
                })
                .Annotation("MySQL:Charset", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "VisitExecutions");
        }
    }
}
