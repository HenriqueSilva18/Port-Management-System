using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DataModel.Migrations
{
    /// <inheritdoc />
    public partial class UpdateSafetyOfficerNationality : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Manifests_Notifications_NotificationId",
                table: "Manifests");

            migrationBuilder.DropIndex(
                name: "IX_Manifests_NotificationId",
                table: "Manifests");

            migrationBuilder.DropColumn(
                name: "CertificationNumber",
                table: "SafetyOfficers");

            migrationBuilder.AlterColumn<string>(
                name: "Id",
                table: "SafetyOfficers",
                type: "varchar(60)",
                maxLength: 60,
                nullable: false,
                oldClrType: typeof(long),
                oldType: "bigint")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn);

            migrationBuilder.AddColumn<string>(
                name: "Nationality",
                table: "SafetyOfficers",
                type: "varchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Nationality",
                table: "SafetyOfficers");

            migrationBuilder.AlterColumn<long>(
                name: "Id",
                table: "SafetyOfficers",
                type: "bigint",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(60)",
                oldMaxLength: 60)
                .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn)
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "CertificationNumber",
                table: "SafetyOfficers",
                type: "varchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Manifests_NotificationId",
                table: "Manifests",
                column: "NotificationId");

            migrationBuilder.AddForeignKey(
                name: "FK_Manifests_Notifications_NotificationId",
                table: "Manifests",
                column: "NotificationId",
                principalTable: "Notifications",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
