using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DataModel.Migrations
{
    /// <inheritdoc />
    public partial class PhysicalResourceStaffAndOperationalWindows : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PhysicalResourceQualification");

            migrationBuilder.DropIndex(
                name: "IX_ResourceStatusHistory_ChangedAt",
                table: "ResourceStatusHistory");

            migrationBuilder.DropIndex(
                name: "IX_ResourceStatusHistory_ResourceCode",
                table: "ResourceStatusHistory");

            migrationBuilder.CreateTable(
                name: "PhysicalResourceOperationalWindow",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    ResourceCode = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    DayOfWeek = table.Column<int>(type: "int", nullable: false),
                    StartMinutes = table.Column<int>(type: "int", nullable: false),
                    EndMinutes = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhysicalResourceOperationalWindow", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhysicalResourceOperationalWindow_PhysicalResource_ResourceC~",
                        column: x => x.ResourceCode,
                        principalTable: "PhysicalResource",
                        principalColumn: "Code",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "PhysicalResourceRequiredStaff",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    ResourceCode = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    QualificationCode = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Count = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhysicalResourceRequiredStaff", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PhysicalResourceRequiredStaff_PhysicalResource_ResourceCode",
                        column: x => x.ResourceCode,
                        principalTable: "PhysicalResource",
                        principalColumn: "Code",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalResourceOperationalWindow_ResourceCode",
                table: "PhysicalResourceOperationalWindow",
                column: "ResourceCode");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalResourceRequiredStaff_ResourceCode",
                table: "PhysicalResourceRequiredStaff",
                column: "ResourceCode");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PhysicalResourceOperationalWindow");

            migrationBuilder.DropTable(
                name: "PhysicalResourceRequiredStaff");

            migrationBuilder.CreateTable(
                name: "PhysicalResourceQualification",
                columns: table => new
                {
                    PhysicalResourceCode = table.Column<string>(type: "varchar(20)", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    QualificationCode = table.Column<string>(type: "varchar(15)", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PhysicalResourceQualification", x => new { x.PhysicalResourceCode, x.QualificationCode });
                    table.ForeignKey(
                        name: "FK_PhysicalResourceQualification_PhysicalResource_PhysicalResou~",
                        column: x => x.PhysicalResourceCode,
                        principalTable: "PhysicalResource",
                        principalColumn: "Code",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PhysicalResourceQualification_Qualifications_QualificationCo~",
                        column: x => x.QualificationCode,
                        principalTable: "Qualifications",
                        principalColumn: "Code",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_ResourceStatusHistory_ChangedAt",
                table: "ResourceStatusHistory",
                column: "ChangedAt");

            migrationBuilder.CreateIndex(
                name: "IX_ResourceStatusHistory_ResourceCode",
                table: "ResourceStatusHistory",
                column: "ResourceCode");

            migrationBuilder.CreateIndex(
                name: "IX_PhysicalResourceQualification_QualificationCode",
                table: "PhysicalResourceQualification",
                column: "QualificationCode");
        }
    }
}
