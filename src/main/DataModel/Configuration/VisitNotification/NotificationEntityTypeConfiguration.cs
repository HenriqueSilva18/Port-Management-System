using DataModel.Model.VisitNotification;
using DataModel.Model.CargoManifest; // // For ManifestDataModel
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // // Configuration for the NotificationDataModel aggregate root.
    public class NotificationEntityTypeConfiguration : IEntityTypeConfiguration<NotificationDataModel>
    {
        public void Configure(EntityTypeBuilder<NotificationDataModel> b)
        {
            // // Set the table name
            b.ToTable("Notifications");
            
            // // Set the primary key
            b.HasKey(n => n.Id);
            
            // // Configure the primary key property (Application-Assigned ID: NTFxxxxxx)
            b.Property(n => n.Id)
                .ValueGeneratedNever()
                .HasMaxLength(60);

            // // Configure Foreign Keys/Identifiers
            b.Property(n => n.RepresentativeId).HasMaxLength(60).IsRequired();
            b.Property(n => n.OrganizationId).HasMaxLength(60).IsRequired();
            b.Property(n => n.VesselIMO).HasMaxLength(15).IsRequired(); // // IMO format

            // // Configure Data Fields
            b.Property(n => n.CargoVolume).IsRequired();
            b.Property(n => n.SpecialRequirements).HasMaxLength(1000);
            b.Property(n => n.ExpectedArrival).IsRequired();
            b.Property(n => n.ExpectedDeparture).IsRequired();
            b.Property(n => n.CargoType).IsRequired(); // // Enum

            // // Configure Status and Decision Fields
            b.Property(n => n.Status).IsRequired();
            b.Property(n => n.AssignedDock).HasMaxLength(60); // // Nullable FK/Identifier
            b.Property(n => n.RejectionReason).HasMaxLength(500); // // Nullable Reason

            // // Configure Flattened Crew Information
            b.Property(n => n.CaptainName).HasMaxLength(100).IsRequired();
            b.Property(n => n.NumCrewMembers).IsRequired();

            // // --- Relationships (Configured in the child entity configurations too, but defining here for clarity) ---
            
            // // 1. Manifests (Children)
            // // Manifests were configured to point to Notification in the ManifestDataModel block.
            // // We set up the relationship here to ensure mapping integrity.
            b.HasMany(n => n.Manifests)
             .WithOne() // // Assumes ManifestDataModel only references Notification
             .HasForeignKey("NotificationId") // // Must match the FK property name in ManifestDataModel
             .OnDelete(DeleteBehavior.Restrict); // // Restrict deletion to protect Manifest data integrity
        }
    }
}