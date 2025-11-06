using DataModel.Model.CargoManifest;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.CargoManifest
{
    // // Configuration for the ManifestEntryDataModel entity.
    public class ManifestEntryEntityTypeConfiguration : IEntityTypeConfiguration<ManifestEntryDataModel>
    {
        public void Configure(EntityTypeBuilder<ManifestEntryDataModel> b)
        {
            // // Set the table name
            b.ToTable("ManifestEntries");
            
            // // Set the primary key
            b.HasKey(e => e.Id);

            // // Configure the primary key property (Application-Assigned ID: MFExxxxxxx)
            b.Property(e => e.Id)
                .ValueGeneratedNever() // // ID is provided by the application
                .HasMaxLength(60);

            // // Configure Foreign Key
            b.Property(e => e.ManifestId)
                .HasMaxLength(60)
                .IsRequired();
            
            // // Configure Value Objects (flattened)
            b.Property(e => e.ContainerISO) // // ISO 6346 (4 letters + 7 digits = 11 chars)
                .HasMaxLength(11)
                .IsRequired();
            
            b.Property(e => e.Description)
                .HasMaxLength(500);

            b.Property(e => e.CargoType) // // Enum maps directly
                .IsRequired();

            // // Position VOs are implicitly configured by being part of the entity
            b.Property(e => e.Bay).IsRequired();
            b.Property(e => e.Row).IsRequired();
            b.Property(e => e.Tier).IsRequired();
        }
    }
}