using DataModel.Model.CargoManifest;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.CargoManifest
{
    // // Configuration for the ManifestDataModel aggregate root.
    public class ManifestEntityTypeConfiguration : IEntityTypeConfiguration<ManifestDataModel>
    {
        public void Configure(EntityTypeBuilder<ManifestDataModel> b)
        {
            // // Set the table name
            b.ToTable("Manifests");
            
            // // Set the primary key
            b.HasKey(m => m.Id);

            // // Configure the primary key property (Application-Assigned ID: CMFxxxxxx)
            b.Property(m => m.Id)
                .ValueGeneratedNever() // // ID is provided by the application
                .HasMaxLength(60);

            // // Configure properties
            b.Property(m => m.NotificationId) // // FK to Notification
                .HasMaxLength(60)
                .IsRequired();
            
            b.Property(m => m.Description)
                .HasMaxLength(500);

            b.Property(m => m.OperationType) // // Enum maps directly
                .IsRequired();
            
            // // --- Relationship: Manifest (1) -> ManifestEntries (N) ---
            b.HasMany(m => m.ManifestEntries)      // // A Manifest has many Entries
                .WithOne(e => e.Manifest)            // // An Entry has one Manifest
                .HasForeignKey(e => e.ManifestId)    // // The FK is in ManifestEntry.ManifestId
                .OnDelete(DeleteBehavior.Cascade);  // // If Manifest is deleted, Entries are deleted
        }
    }
}