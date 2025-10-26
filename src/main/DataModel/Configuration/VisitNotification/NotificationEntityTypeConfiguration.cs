using DataModel.Model.VisitNotification;
// No longer need DataModel.Model.CargoManifest
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // Configuration for the NotificationDataModel aggregate root.
    public class NotificationEntityTypeConfiguration : IEntityTypeConfiguration<NotificationDataModel>
    {
        public void Configure(EntityTypeBuilder<NotificationDataModel> b)
        {
            // Set the table name
            b.ToTable("Notifications");
            
            // Set the primary key
            b.HasKey(n => n.Id);
            
            // Configure the primary key property (Application-Assigned ID: VNFxxxxxx)
            b.Property(n => n.Id)
                .ValueGeneratedNever()
                .HasMaxLength(60);

            // Configure Foreign Keys/Identifiers
            b.Property(n => n.RepresentativeId).HasMaxLength(60).IsRequired();
            b.Property(n => n.OrganizationId).HasMaxLength(60).IsRequired();
            b.Property(n => n.VesselIMO).HasMaxLength(15).IsRequired(); // IMO format

            // Configure Data Fields
            b.Property(n => n.CargoVolume).IsRequired();
            b.Property(n => n.SpecialRequirements).HasMaxLength(1000);
            b.Property(n => n.ExpectedArrival).IsRequired();
            b.Property(n => n.ExpectedDeparture).IsRequired();
            b.Property(n => n.CargoType).IsRequired(); // Enum

            // Configure Status and Decision Fields
            b.Property(n => n.Status).IsRequired();
            b.Property(n => n.AssignedDock).HasMaxLength(60); // Nullable FK/Identifier
            b.Property(n => n.RejectionReason).HasMaxLength(500); // Nullable Reason

            // Configure Flattened Crew Information
            b.Property(n => n.CaptainName).HasMaxLength(100).IsRequired();
            b.Property(n => n.NumCrewMembers).IsRequired();

            // --- Relationships (Configured in the child entity configurations) ---
            
            // 1. SafetyOfficers (Owned) - Configured in SafetyOfficerEntityTypeConfiguration
            // 2. DecisionLog (Owned) - Configured in DecisionLogEntryEntityTypeConfiguration
            
            // 3. Manifests (Referenced) - This relationship is configured in
            //    ManifestEntityTypeConfiguration (HasOne Notification)
            //    We REMOVE the HasMany from here.
        }
    }
}