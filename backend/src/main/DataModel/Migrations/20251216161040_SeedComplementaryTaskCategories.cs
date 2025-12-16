using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace DataModel.Migrations
{
    /// <inheritdoc />
    public partial class SeedComplementaryTaskCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "ComplementaryTaskCategories",
                columns: new[] { "Id", "Name" },
                values: new object[,]
                {
                    { "11111111-1111-1111-1111-111111111111", "Cleaning" },
                    { "22222222-2222-2222-2222-222222222222", "Maintenance" },
                    { "33333333-3333-3333-3333-333333333333", "Inspection" },
                    { "44444444-4444-4444-4444-444444444444", "Fuelling" },
                    { "55555555-5555-5555-5555-555555555555", "Security" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "ComplementaryTaskCategories",
                keyColumn: "Id",
                keyValue: "11111111-1111-1111-1111-111111111111");

            migrationBuilder.DeleteData(
                table: "ComplementaryTaskCategories",
                keyColumn: "Id",
                keyValue: "22222222-2222-2222-2222-222222222222");

            migrationBuilder.DeleteData(
                table: "ComplementaryTaskCategories",
                keyColumn: "Id",
                keyValue: "33333333-3333-3333-3333-333333333333");

            migrationBuilder.DeleteData(
                table: "ComplementaryTaskCategories",
                keyColumn: "Id",
                keyValue: "44444444-4444-4444-4444-444444444444");

            migrationBuilder.DeleteData(
                table: "ComplementaryTaskCategories",
                keyColumn: "Id",
                keyValue: "55555555-5555-5555-5555-555555555555");
        }
    }
}
