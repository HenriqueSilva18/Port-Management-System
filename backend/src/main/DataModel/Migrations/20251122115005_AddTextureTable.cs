using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DataModel.Migrations
{
    /// <inheritdoc />
    public partial class AddTextureTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Texture",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    ObjectType = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ObjectId = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ColorMap = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    RoughnessMap = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    BumpMap = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    NormalMap = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    RepeatU = table.Column<double>(type: "double", nullable: false),
                    RepeatV = table.Column<double>(type: "double", nullable: false),
                    BaseColor = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Metalness = table.Column<double>(type: "double", nullable: true),
                    Roughness = table.Column<double>(type: "double", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Texture", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Texture_ObjectType_ObjectId",
                table: "Texture",
                columns: new[] { "ObjectType", "ObjectId" });

            // Seed texture data
            migrationBuilder.InsertData(
                table: "Texture",
                columns: new[] { "ObjectType", "ObjectId", "ColorMap", "RoughnessMap", "NormalMap", "RepeatU", "RepeatV", "BaseColor", "Metalness", "Roughness" },
                values: new object[,]
                {
                    { "dock", null, "https://threejs.org/examples/textures/brick_diffuse.jpg", null, "https://threejs.org/examples/textures/brick_normal.jpg", 2.0, 2.0, "#8B7355", 0.1, 0.8 },
                    { "container_yard", null, "https://threejs.org/examples/textures/hardwood2_diffuse.jpg", null, null, 3.0, 3.0, "#95A5A6", 0.0, 0.9 },
                    { "warehouse", null, "https://threejs.org/examples/textures/terrain/grasslight-big.jpg", null, null, 2.0, 2.0, "#BDC3C7", 0.0, 0.8 },
                    { "crane", null, "https://threejs.org/examples/textures/metal_plate_diffuse.jpg", null, null, 1.0, 1.0, "#FFAA00", 0.4, 0.6 },
                    { "vessel", null, "https://threejs.org/examples/textures/metal_plate_diffuse.jpg", null, null, 1.5, 1.5, "#34495E", 0.2, 0.7 }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Texture");
        }
    }
}
